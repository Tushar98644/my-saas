import { createHash, randomUUID } from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { roomPart } from "@/db/locks";
import { savedPosts } from "@/db/schema";
import { insertFrom, part, selecting, together, type FieldRow, type Part } from "@/db/together";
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

export const LIST_COLUMNS = {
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

export function toSavedPost(row: Omit<SavedPost, "site"> & { site: string }): SavedPost {
  return { ...row, site: readSite(row.site) };
}

function clip(value: string, max: number): string {
  return cleanLine(value).slice(0, max);
}

// Saving a link already saved refreshes its copy of the post and keeps its place on the board.
export async function savePost(
  userId: string,
  input: PostInput,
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
      from: sql`from "room" where "mine" or "held" < ${EXTENSION_LIMITS.savedPosts}`,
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

export async function listSavedPosts(userId: string): Promise<SavedPost[]> {
  const db = await getDb();
  const rows = await db
    .select(LIST_COLUMNS)
    .from(savedPosts)
    .where(eq(savedPosts.userId, userId))
    .orderBy(desc(savedPosts.savedAt), desc(savedPosts.id))
    .limit(EXTENSION_LIMITS.savedPosts);
  return rows.map(toSavedPost);
}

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
