import { and, desc, eq, getTableColumns, isNull, ne, or, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { applications, writings } from "@/db/schema";
import { part, selecting, type RowsOf } from "@/db/together";
import type { AccountId } from "@/features/auth/lib/session";
import { listingIdOf } from "@/features/jobs/lib/store/codes";
import { lockJob } from "@/features/jobs/lib/match/paywall";
import { listingRows, snapshotRow } from "@/features/jobs/lib/read/records";
import { readHistory } from "@/features/applications/lib/status";
import type { ApplicationThread, ThreadJob } from "@/features/applications/lib/thread";
import { toWriting } from "@/features/letters/lib/records";
import { APPLICATION_COLUMNS, toApplication } from "./records";

const THREAD_WRITINGS = 50;

export function threadReads(userId: AccountId, id: string | null) {
  const own = id ? and(eq(applications.userId, userId), eq(applications.id, id)) : sql`false`;
  return {
    found: part(
      {
        ...APPLICATION_COLUMNS,
        statusHistory: applications.statusHistory,
        storedJob: applications.job,
      },
      (columns) => selecting.select(columns).from(applications).where(own).limit(1),
    ),
    letters: part(getTableColumns(writings), (columns) =>
      selecting
        .select(columns)
        .from(writings)
        .innerJoin(
          applications,
          or(
            eq(writings.applicationId, applications.id),
            and(
              isNull(writings.applicationId),
              ne(applications.jobUrl, ""),
              eq(writings.jobUrl, applications.jobUrl),
            ),
          ),
        )
        .where(and(eq(writings.userId, userId), own))
        .orderBy(desc(writings.createdAt), desc(writings.id))
        .limit(THREAD_WRITINGS),
    ),
  };
}

export async function threadOf(
  { found, letters }: RowsOf<ReturnType<typeof threadReads>>,
  full: boolean,
): Promise<ApplicationThread | null> {
  const [row] = found;
  if (!row) return null;
  const { statusHistory, storedJob, ...columns } = row;
  const application = toApplication(columns);

  const listing = application.jobId ? listingIdOf(application.jobId) : null;
  const [listed] = listing === null ? [] : await listingRows(await getDb(), [listing]);

  const jobRow =
    listed ?? (application.jobId && storedJob ? snapshotRow(application.jobId, storedJob) : null);
  const job: ThreadJob | null = jobRow
    ? {
        id: jobRow.id,
        company: jobRow.company,
        title: jobRow.title,
        location: jobRow.location,
        remote: jobRow.remote,
        // Paywall: on Free only a link the application was saved with shows.
        url: full || application.jobUrl === jobRow.url ? jobRow.url : lockJob(jobRow).url,
        postedAt: jobRow.postedAt,
        closed: jobRow.closed,
        source: jobRow.source,
      }
    : null;

  return {
    application,
    history: readHistory(statusHistory),
    job,
    writings: letters.map(toWriting),
  };
}
