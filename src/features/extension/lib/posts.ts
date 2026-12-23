import { createHash, randomUUID } from "node:crypto";
import { and, desc, eq, exists, isNotNull, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { roomPart } from "@/db/locks";
import { applications, savedJobs, savedPosts } from "@/db/schema";
import {
  insertFrom,
  part,
  selecting,
  together,
  type FieldRow,
  type Part,
  type RowsOf,
} from "@/db/together";
import type { AccountId } from "@/features/auth/lib/session";
import { cleanLine } from "@/features/applications/lib/schema";
import { EXTENSION_LIMITS, type SavedPost, type SavedPostRef } from "./types";
import { canonicalJobUrl, JOB_SITES, type JobSite } from "./urls";

function postKey(canonicalUrl: string): string {
  return createHash("sha256").update(canonicalUrl).digest("base64url");
}

export type PostInput = {
  url: string;
  site: JobSite;
  title: string;
  company: string;
  location: string;
  text: string;
};

export type SavePostResult =
  | { status: "saved"; ref: SavedPostRef; created: boolean }
  | { status: "bad_url" }
  | { status: "limit_reached" }
  | { status: "no_user" };

const LIST_COLUMNS = {
  id: savedPosts.id,
  url: savedPosts.url,
  site: savedPosts.site,
  title: savedPosts.title,
  company: savedPosts.company,
  location: savedPosts.location,
  savedAt: savedPosts.savedAt,
  updatedAt: savedPosts.updatedAt,
};

function readSite(value: string): JobSite {
  return (JOB_SITES as readonly string[]).includes(value) ? (value as JobSite) : "other";
}

function toSavedPost(row: Omit<SavedPost, "site"> & { site: string }): SavedPost {
  return { ...row, site: readSite(row.site) };
}

function clip(value: string, max: number): string {
  return cleanLine(value).slice(0, max);
}

// Saving a link already saved refreshes its copy of the post and keeps its place on the board, past `max` (the plan's
// number, SAVED_JOB_LIMITS) too.
export async function savePost(
  userId: string,
  input: PostInput,
  max: number,
  now = Date.now(),
): Promise<SavePostResult> {
  const url = canonicalJobUrl(input.url);
  if (!url || url.length > EXTENSION_LIMITS.urlChars) return { status: "bad_url" };
  const key = postKey(url);
  const values = {
    url,
    site: input.site,
    title: clip(input.title, EXTENSION_LIMITS.titleChars),
    company: clip(input.company, EXTENSION_LIMITS.companyChars),
    location: clip(input.location, EXTENSION_LIMITS.locationChars),
    post: input.text.trim().slice(0, EXTENSION_LIMITS.postChars),
    updatedAt: now,
  };
  const { room, saved } = await together(await getDb(), {
    room: roomPart(userId, "saved_posts", key),
    saved: insertFrom(savedPosts, {
      values: { id: randomUUID(), userId, urlKey: key, savedAt: now, ...values },
      from: sql`from "room" where "mine" or "held" < ${max}`,
      conflict: { on: [savedPosts.userId, savedPosts.urlKey], set: values },
      returning: { id: savedPosts.id, savedAt: savedPosts.savedAt },
    }),
  });
  const [row] = saved;
  if (!row) return { status: room.length > 0 ? "limit_reached" : "no_user" };
  return {
    status: "saved",
    ref: { key, id: row.id, savedAt: row.savedAt },
    created: !room[0]?.mine,
  };
}

// The posts, and the links the account's saved jobs and applications on Otto were kept with, read only when it has a
// post to compare them with.
export const savedPostReads = (id: AccountId) => {
  const any = exists(
    selecting.select({ id: savedPosts.id }).from(savedPosts).where(eq(savedPosts.userId, id)),
  );
  const link = (job: typeof savedJobs.job | typeof applications.job) =>
    sql<string | null>`${job}->>'url'`.as("url");
  return {
    postJobs: part({ jobId: sql<string>`job_id`, url: sql<string | null>`url` }, () =>
      selecting
        .select({ jobId: sql<string>`${savedJobs.jobId}`.as("job_id"), url: link(savedJobs.job) })
        .from(savedJobs)
        .where(and(eq(savedJobs.userId, id), any))
        .unionAll(
          selecting
            .select({
              jobId: sql<string>`${applications.jobId}`.as("job_id"),
              url: link(applications.job),
            })
            .from(applications)
            .where(and(eq(applications.userId, id), isNotNull(applications.jobId), any)),
        ),
    ),
    savedPosts: part(LIST_COLUMNS, (row) =>
      selecting
        .select(row)
        .from(savedPosts)
        .where(eq(savedPosts.userId, id))
        .orderBy(desc(savedPosts.savedAt), desc(savedPosts.id))
        .limit(EXTENSION_LIMITS.savedPosts),
    ),
  };
};

export function postsOf({
  postJobs,
  savedPosts: rows,
}: RowsOf<ReturnType<typeof savedPostReads>>): SavedPost[] {
  const jobs = new Map(postJobs.map(({ jobId, url }) => [canonicalJobUrl(url ?? ""), jobId]));
  return rows.map((row) => {
    const jobId = jobs.get(canonicalJobUrl(row.url) ?? "");
    return { ...toSavedPost(row), ...(jobId ? { jobId } : {}) };
  });
}

export const listSavedPosts = async (userId: string): Promise<SavedPost[]> =>
  postsOf(await together(await getDb(), savedPostReads(userId)));

export const savedPostRefsPart = (id: AccountId): Part<SavedPostRef> =>
  part({ key: savedPosts.urlKey, id: savedPosts.id, savedAt: savedPosts.savedAt }, (row) =>
    selecting
      .select(row)
      .from(savedPosts)
      .where(eq(savedPosts.userId, id))
      .orderBy(desc(savedPosts.savedAt), desc(savedPosts.id))
      .limit(EXTENSION_LIMITS.savedPosts),
  );

export async function getSavedPost(
  userId: string,
  id: string,
): Promise<(SavedPost & { text: string }) | null> {
  const db = await getDb();
  const [row] = await db
    .select({ ...LIST_COLUMNS, text: savedPosts.post })
    .from(savedPosts)
    .where(and(eq(savedPosts.userId, userId), eq(savedPosts.id, id)))
    .limit(1);
  return row ? { ...toSavedPost(row), text: row.text } : null;
}

export async function deleteSavedPost(userId: string, id: string): Promise<boolean> {
  const db = await getDb();
  const gone = await db
    .delete(savedPosts)
    .where(and(eq(savedPosts.userId, userId), eq(savedPosts.id, id)))
    .returning({ id: savedPosts.id });
  return gone.length > 0;
}

const VERSION_COLUMNS = {
  total: sql<number>`count(*)`,
  newest: sql<string | null>`max(${savedPosts.updatedAt})::text`,
};

export const savedPostsVersionPart = (id: AccountId) =>
  part(VERSION_COLUMNS, (row) =>
    selecting.select(row).from(savedPosts).where(eq(savedPosts.userId, id)),
  );

export const savedPostsVersion = ([row]: readonly FieldRow<typeof VERSION_COLUMNS>[]) =>
  `${row?.total ?? 0}:${row?.newest ?? ""}`;
