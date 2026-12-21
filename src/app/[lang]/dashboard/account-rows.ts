import "server-only";
import { asc, desc, eq, sql } from "drizzle-orm";
import { APPLICATION_COLUMNS, APPLICATIONS_ORDER } from "@/app/api/applications/records";
import { MAX_RESUMES_PER_USER } from "@/config/plans";
import { getDb } from "@/db/client";
import { resumes, savedPosts, users, userSettings } from "@/db/schema";
import { part, selecting, type RowsOf } from "@/db/together";
import { SHARED_COLUMNS } from "@/features/account/lib/settings";
import { APPLICATION_LIMITS } from "@/features/applications/lib/schema";
import type { AccountId } from "@/features/auth/lib/session";
import type { SessionUser } from "@/features/auth/lib/types";
import { meterReads } from "@/features/billing/lib/usage/meter-rows";
import { LIST_COLUMNS } from "@/features/extension/lib/posts";
import { EXTENSION_LIMITS } from "@/features/extension/lib/types";
import { SAVED_JOBS_ORDER } from "@/features/jobs/lib/read/records";
import { SAVED_JOBS_LIMIT } from "@/features/jobs/lib/types";
import { WRITINGS_ORDER } from "@/features/letters/lib/records";
import { WRITING_LIMITS } from "@/features/letters/lib/schema";

// A dashboard page load reads the database twice at most: who is asking with what the frame shows (signedIn with
// frameReads), then the page's lists. Adding a read here means adding it to one of them, not a query of its own.

const only = <T extends object>(columns: T) =>
  Object.fromEntries(Object.keys(columns).map((key) => [key, true])) as { [K in keyof T]: true };

const { hasPrep, ...APPLICATION_FIELDS } = APPLICATION_COLUMNS;

// What the frame around every page shows: allowances, credit, settings, and which resumes the account keeps.
export const frameReads = (id: AccountId, now: number) => ({
  ...meterReads(id, now),
  settings: part({ ...SHARED_COLUMNS, deletedResumes: userSettings.deletedResumes }, (row) =>
    selecting.select(row).from(userSettings).where(eq(userSettings.userId, id)),
  ),
  resumes: part({ id: resumes.id, updatedAt: resumes.updatedAt }, (row) =>
    selecting
      .select(row)
      .from(resumes)
      .where(eq(resumes.userId, id))
      .orderBy(desc(resumes.updatedAt), asc(resumes.id))
      .limit(MAX_RESUMES_PER_USER),
  ),
});

export type FrameRows = RowsOf<ReturnType<typeof frameReads>>;

// The page's lists. Applications come two pages at once, so a long list is whole when the page hydrates.
export async function listRows(user: SessionUser, lists: { saved: boolean; tracker: boolean }) {
  const db = await getDb();
  return db.query.users.findFirst({
    columns: { id: true },
    where: eq(users.id, user.id),
    extras: {
      letters: sql<number>`(select count(*) from public.writings w where w.user_id = ${users.id})`
        .mapWith(Number)
        .as("letters"),
    },
    with: {
      applications: {
        columns: only(APPLICATION_FIELDS),
        extras: { hasPrep: hasPrep.as("has_prep") },
        orderBy: APPLICATIONS_ORDER,
        limit: 2 * APPLICATION_LIMITS.pageSize + 1,
      },
      savedJobs: {
        columns: { jobId: true, savedAt: true, job: true },
        orderBy: SAVED_JOBS_ORDER,
        limit: lists.saved ? SAVED_JOBS_LIMIT : 0,
      },
      writings: { orderBy: WRITINGS_ORDER, limit: lists.tracker ? WRITING_LIMITS.listed : 0 },
      savedPosts: {
        columns: only(LIST_COLUMNS),
        orderBy: [desc(savedPosts.savedAt), desc(savedPosts.id)],
        limit: lists.tracker ? EXTENSION_LIMITS.savedPosts : 0,
      },
    },
  });
}

export type ListRows = NonNullable<Awaited<ReturnType<typeof listRows>>>;
