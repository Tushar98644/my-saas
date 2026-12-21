import { and, desc, eq, isNull, or } from "drizzle-orm";
import { getDb } from "@/db/client";
import { applications, writings } from "@/db/schema";
import { listingIdOf } from "@/features/jobs/lib/feed/codes";
import { lockJob } from "@/features/jobs/lib/feed/paywall";
import { listingRows, snapshotRow } from "@/features/jobs/lib/feed/records";
import { readHistory } from "@/features/applications/lib/status";
import type { ApplicationThread, ThreadJob } from "@/features/applications/lib/thread";
import { toWriting } from "@/features/letters/lib/records";
import { APPLICATION_COLUMNS, toApplication } from "./records";

const THREAD_WRITINGS = 50;

export async function getApplicationThread(
  userId: string,
  id: string,
  full: boolean,
): Promise<ApplicationThread | null> {
  const db = await getDb();
  const [row] = await db
    .select({
      ...APPLICATION_COLUMNS,
      statusHistory: applications.statusHistory,
      storedJob: applications.job,
    })
    .from(applications)
    .where(and(eq(applications.userId, userId), eq(applications.id, id)))
    .limit(1);
  if (!row) return null;
  const { statusHistory, storedJob, ...columns } = row;
  const application = toApplication(columns);

  const listing = application.jobId ? listingIdOf(application.jobId) : null;
  const [jobRows, writingRows] = await Promise.all([
    listing === null ? Promise.resolve([]) : listingRows(db, [listing]),
    db
      .select()
      .from(writings)
      .where(
        and(
          eq(writings.userId, userId),
          application.jobUrl
            ? or(
                eq(writings.applicationId, id),
                and(isNull(writings.applicationId), eq(writings.jobUrl, application.jobUrl)),
              )
            : eq(writings.applicationId, id),
        ),
      )
      .orderBy(desc(writings.createdAt), desc(writings.id))
      .limit(THREAD_WRITINGS),
  ]);

  // A job that's gone shows as the application kept it.
  const jobRow =
    jobRows[0] ??
    (application.jobId && storedJob ? snapshotRow(application.jobId, storedJob) : null);
  const job: ThreadJob | null = jobRow
    ? {
        id: jobRow.id,
        company: jobRow.company,
        title: jobRow.title,
        location: jobRow.location,
        remote: jobRow.remote,
        // The paywall (paywall.ts): an application names its job by id, so on Free only a link it was saved with shows.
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
    writings: writingRows.map(toWriting),
  };
}
