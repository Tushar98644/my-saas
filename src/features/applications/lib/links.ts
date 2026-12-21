import { and, desc, eq, isNull, or, sql, type SQL } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import type { Db, Tx } from "@/db/client";
import { applications, jobBoards, writings } from "@/db/schema";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import { listingId, listingIdOf, publicJobId } from "@/features/jobs/lib/feed/codes";
import { jobIdsByUrl } from "@/features/jobs/lib/feed/packs";
import { listingRows, snapshotOf } from "@/features/jobs/lib/feed/records";
import type { JobSnapshot } from "@/features/jobs/lib/feed/types";

type Executor = Db | Tx;

export type JobFacts = { jobUrl: string; company: string; role: string };

function sameJob(
  left: { url: AnyPgColumn; company: AnyPgColumn; role: AnyPgColumn },
  right: JobFacts,
): SQL {
  const byName = right.company
    ? sql`(lower(${left.company}) = lower(${right.company}) and lower(${left.role}) = lower(${right.role}))`
    : null;
  if (!right.jobUrl) return byName ?? sql`false`;
  if (!byName) return eq(left.url, right.jobUrl);
  return or(eq(left.url, right.jobUrl), and(eq(left.url, ""), byName))!;
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Each board's link pattern as a test that gives back the job's own id.
async function linkPatterns(db: Executor): Promise<{ board: number; test: RegExp }[]> {
  const rows = jobFilesOn()
    ? await fileTemplates()
    : await db
        .select({ id: jobBoards.id, template: jobBoards.urlTemplate })
        .from(jobBoards)
        .where(sql`${jobBoards.urlTemplate} <> ''`);
  return rows.map((row) => {
    // The first {id} is captured; any later one must repeat it.
    const [first = "", after = "", ...more] = row.template.split("{id}");
    const rest = more.map((part) => `\\1${escape(part)}`).join("");
    return { board: row.id, test: new RegExp(`^${escape(first)}(.+?)${escape(after)}${rest}$`) };
  });
}

// The job files' private board link patterns (src/features/jobs/lib/files/export.ts); none without the R2 read key.
async function fileTemplates(): Promise<{ id: number; template: string }[]> {
  const { privateFile, readPagesFile } = await import("@/features/jobs/lib/files/read");
  const bytes = await privateFile("templates.br");
  return bytes
    ? readPagesFile<[number, string][]>(bytes).map(([id, template]) => ({ id, template }))
    : [];
}

// The open job a link or id names, with what to keep of it: by link only when exactly one job has it.
export async function linkedJob(
  db: Executor,
  jobId: string | null,
  jobUrl: string,
): Promise<{ id: string; job: JobSnapshot } | null> {
  const listing = jobId ? listingIdOf(jobId) : null;
  if (listing !== null) {
    const [row] = await listingRows(db, [listing]);
    if (row) return { id: row.id, job: snapshotOf(row) };
  }
  if (!jobUrl) return null;
  const ids = new Set<number>();
  for (const { board, test } of await linkPatterns(db)) {
    const ext = test.exec(jobUrl)?.[1];
    if (ext) ids.add(listingId(board, ext));
  }
  // A link the job keeps as its own (one no board's url template makes).
  const stored = (await jobIdsByUrl(db, jobUrl)).map((id) => ({ id }));
  for (const row of stored) ids.add(row.id);
  const rows = (await listingRows(db, [...ids])).filter((row) => row.url === jobUrl);
  const [only] = rows;
  return rows.length === 1 && only
    ? { id: publicJobId(only.listing), job: snapshotOf(only) }
    : null;
}

export async function linkWritings(
  db: Executor,
  userId: string,
  applicationId: string,
  job: JobFacts,
): Promise<void> {
  await db
    .update(writings)
    .set({ applicationId })
    .where(
      and(
        eq(writings.userId, userId),
        isNull(writings.applicationId),
        sameJob({ url: writings.jobUrl, company: writings.company, role: writings.role }, job),
      ),
    );
}

export async function applicationForWriting(
  db: Executor,
  userId: string,
  applicationId: string | null,
  job: JobFacts,
): Promise<string | null> {
  const own = eq(applications.userId, userId);
  if (applicationId) {
    const [row] = await db
      .select({ id: applications.id })
      .from(applications)
      .where(and(own, eq(applications.id, applicationId)))
      .limit(1);
    if (row) return row.id;
  }
  if (!job.jobUrl && !job.company) return null;
  const [row] = await db
    .select({ id: applications.id })
    .from(applications)
    .where(
      and(
        own,
        sameJob(
          { url: applications.jobUrl, company: applications.company, role: applications.role },
          job,
        ),
      ),
    )
    .orderBy(desc(applications.appliedAt), desc(applications.id))
    .limit(1);
  return row?.id ?? null;
}
