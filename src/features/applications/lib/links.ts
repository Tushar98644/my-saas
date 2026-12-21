import { and, desc, eq, isNull, or, sql, type SQL, type SQLWrapper } from "drizzle-orm";
import type { Db, Tx } from "@/db/client";
import { applications, jobBoards, writings } from "@/db/schema";
import { part, selecting } from "@/db/together";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import { listingId, listingIdOf, publicJobId } from "@/features/jobs/lib/store/codes";
import { jobIdsByUrl } from "@/features/jobs/lib/store/packs";
import { listingRows, snapshotOf } from "@/features/jobs/lib/read/records";
import type { JobSnapshot } from "@/features/jobs/lib/types";

type Executor = Db | Tx;

export type JobFacts = { jobUrl: string; company: string; role: string };

type FactColumns = { [K in keyof JobFacts]: SQLWrapper };

// The same link; or the same company and role when one of the two has no link. An empty fact matches nothing.
function sameJob(left: FactColumns, right: FactColumns): SQL {
  const byLink = sql`(${right.jobUrl} <> '' and ${left.jobUrl} = ${right.jobUrl})`;
  const byName = sql`(${right.company} <> '' and lower(${left.company}) = lower(${right.company}) and lower(${left.role}) = lower(${right.role}))`;
  return sql`(${byLink} or (${byName} and (${right.jobUrl} = '' or ${left.jobUrl} = '')))`;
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

// Letters written for a job join the application another part of the statement, named `application`, saved for it;
// `when` picks the row.
export const linkWritings = (userId: string, application: string, when = sql`true`) =>
  part({ id: writings.id }, ({ id }) => {
    const saved = (column: string) => sql`${sql.identifier(application)}.${sql.identifier(column)}`;
    const facts = { jobUrl: saved("jobUrl"), company: saved("company"), role: saved("role") };
    return sql`update ${writings} set application_id = ${saved("id")} from ${sql.identifier(application)} where ${and(
      eq(writings.userId, userId),
      isNull(writings.applicationId),
      sameJob(writings, facts),
      when,
    )} returning ${id}`;
  });

// The application a new letter belongs to: the one it names, else the newest for the same job.
export function applicationForWriting(
  userId: string,
  applicationId: string | null,
  job: JobFacts,
): SQL {
  const facts = {
    jobUrl: sql`${job.jobUrl}::text`,
    company: sql`${job.company}::text`,
    role: sql`${job.role}::text`,
  };
  const named = sql`${applications.id} is not distinct from ${applicationId}::uuid`;
  const found = selecting
    .select({ id: applications.id })
    .from(applications)
    .where(and(eq(applications.userId, userId), or(named, sameJob(applications, facts))))
    .orderBy(desc(named), desc(applications.appliedAt), desc(applications.id))
    .limit(1);
  return sql`${found}`;
}
