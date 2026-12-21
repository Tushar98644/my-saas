import "server-only";
import { asc, desc, eq, sql } from "drizzle-orm";
import { APPLICATION_COLUMNS, APPLICATIONS_ORDER } from "@/app/api/applications/records";
import { MAX_RESUMES_PER_USER } from "@/config/plans";
import { getDb } from "@/db/client";
import { resumes, savedPosts, users } from "@/db/schema";
import { SHARED_COLUMNS } from "@/features/account/lib/settings";
import { APPLICATION_LIMITS } from "@/features/applications/lib/schema";
import type { SessionUser } from "@/features/auth/lib/types";
import { topupsThisPeriod } from "@/features/billing/lib/credit";
import { countedNow } from "@/features/billing/lib/usage/usage";
import { LIST_COLUMNS } from "@/features/extension/lib/posts";
import { EXTENSION_LIMITS } from "@/features/extension/lib/types";
import { SAVED_JOBS_ORDER } from "@/features/jobs/lib/feed/records";
import { SAVED_JOBS_LIMIT } from "@/features/jobs/lib/feed/types";
import { WRITINGS_ORDER } from "@/features/letters/lib/records";
import { WRITING_LIMITS } from "@/features/letters/lib/schema";

// A dashboard page load reads the database three times at most: who is asking (getCurrentAccount), then these two
// statements side by side. Adding a read here means adding it to one of them, not a query of its own.

const only = <T extends object>(columns: T) =>
  Object.fromEntries(Object.keys(columns).map((key) => [key, true])) as { [K in keyof T]: true };

const { hasPrep, ...APPLICATION_FIELDS } = APPLICATION_COLUMNS;

// What the frame around every page shows: allowances, credit, settings, and which resumes the account keeps.
export async function frameRows(user: SessionUser, now = Date.now()) {
  const db = await getDb();
  const rows = await db.query.users.findFirst({
    columns: { creditCents: true },
    where: eq(users.id, user.id),
    with: {
      settings: { columns: { ...only(SHARED_COLUMNS), deletedResumes: true } },
      usage: { columns: { feature: true, count: true, bonus: true }, where: countedNow(user, now) },
      billing: { columns: { cents: true }, where: topupsThisPeriod(user, now) },
      resumes: {
        columns: { id: true, updatedAt: true },
        orderBy: [desc(resumes.updatedAt), asc(resumes.id)],
        limit: MAX_RESUMES_PER_USER,
      },
    },
  });
  return rows && { ...rows, now };
}

export type FrameRows = NonNullable<Awaited<ReturnType<typeof frameRows>>>;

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
