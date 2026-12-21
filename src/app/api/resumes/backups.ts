import { and, eq, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { MAX_RESUMES_PER_USER } from "@/config/plans";
import { getDb } from "@/db/client";
import { lockUser } from "@/db/locks";
import { resumes, userSettings } from "@/db/schema";
import type { ResumeVersions } from "@/lib/api/seeds";
import { log } from "@/lib/log";
import { type Resume } from "@/lib/resume/schema";
import { ResumeSchema } from "@/lib/resume/validation";
import { MAX_KNOWN_RESUMES, type KnownResumes } from "@/lib/sync/api-types";

// Deletes leave a tombstone (user_settings.deleted_resumes, id to time), or another device would see the resume missing and upload it again.

// MAX_RESUMES_PER_USER x 80 KiB keeps GET /api/resumes under Vercel's 4.5 MB response limit.
export const MAX_RESUME_BYTES = 80 * 1024;
export const MAX_DELETED_IDS_LISTED = 500;
export const MAX_TOMBSTONES_PER_USER = 1_000;
export const TOMBSTONE_MAX_AGE_MS = 180 * 24 * 60 * 60 * 1_000;

export const KnownResumesSchema = z.object({
  known: z
    .record(ResumeSchema.shape.id, z.number().int().nonnegative())
    .refine((known) => Object.keys(known).length <= MAX_KNOWN_RESUMES, "Too many resumes."),
});

export type SaveStatus =
  "saved" | "stale" | "deleted" | "too_large" | "limit_reached" | "plan_limit" | "no_user";

export type BackupList = { resumes: Resume[]; deletedIds: string[]; unchanged: string[] };

// postgres.js returns the rows; PGlite (dev and tests) wraps them.
function rowsOf<T>(result: unknown): T[] {
  return (Array.isArray(result) ? result : (result as { rows: T[] }).rows) as T[];
}

// One statement is one snapshot: a delete landing mid-request can't list a resume as live and deleted.
export async function listBackups(userId: string, known: KnownResumes = {}): Promise<BackupList> {
  const db = await getDb();
  // A resume at the version in `known` comes back as its id alone, so its data is never read.
  const rows = rowsOf<{ kind: string; id: string; data: unknown }>(
    await db.execute(sql`
      select kind, id, data, n from (
        select 'resume' as kind, r.id,
          case when k.value is null or k.value::float8 <> r.updated_at::float8 then r.data end as data,
          row_number() over (order by r.updated_at desc, r.id asc) as n
        from ${resumes} r
        left join jsonb_each_text(${JSON.stringify(known)}::jsonb) k on k.key = r.id
        where r.user_id = ${userId}
      ) live
      where n <= ${MAX_RESUMES_PER_USER}
      union all
      select kind, id, null, n from (
        select 'deleted' as kind, t.key as id,
          row_number() over (order by t.value::bigint desc, t.key desc) as n
        from ${userSettings} s, jsonb_each_text(s.deleted_resumes) t
        where s.user_id = ${userId}
      ) gone
      where n <= ${MAX_DELETED_IDS_LISTED}
      order by kind, n
    `),
  );
  const list: Resume[] = [];
  const unchanged: string[] = [];
  const deletedIds: string[] = [];
  for (const row of rows) {
    if (row.kind === "deleted") deletedIds.push(row.id);
    else if (row.data === null) unchanged.push(row.id);
    else {
      const parsed = ResumeSchema.safeParse(row.data);
      if (parsed.success) list.push(parsed.data);
      else log.warn("resumes.invalid_row", { resumeId: row.id });
    }
  }
  return { resumes: list, deletedIds, unchanged };
}

// listBackups' rows as versions only, for lib/api/seeds' listFromVersions.
export async function listBackupVersions(userId: string): Promise<ResumeVersions> {
  const db = await getDb();
  const rows = rowsOf<{ kind: string; id: string; updated_at: number | null }>(
    await db.execute(sql`
      select kind, id, updated_at, n from (
        select 'resume' as kind, r.id, r.updated_at::float8 as updated_at,
          row_number() over (order by r.updated_at desc, r.id asc) as n
        from ${resumes} r
        where r.user_id = ${userId}
      ) live
      where n <= ${MAX_RESUMES_PER_USER}
      union all
      select kind, id, null, n from (
        select 'deleted' as kind, t.key as id,
          row_number() over (order by t.value::bigint desc, t.key desc) as n
        from ${userSettings} s, jsonb_each_text(s.deleted_resumes) t
        where s.user_id = ${userId}
      ) gone
      where n <= ${MAX_DELETED_IDS_LISTED}
      order by kind, n
    `),
  );
  const versions: ResumeVersions = { resumes: [], deletedIds: [] };
  for (const row of rows) {
    if (row.kind === "deleted") versions.deletedIds.push(row.id);
    else versions.resumes.push({ id: row.id, updatedAt: Number(row.updated_at) });
  }
  return versions;
}

// Under the account's row lock, so concurrent saves can't pass the limits or slip past a delete; only a new copy counts, so one past planLimit still saves what it has.
export async function saveBackup(
  userId: string,
  resume: Resume,
  now: number,
  planLimit: number,
  base?: number,
  { tailoredApart = false }: { tailoredApart?: boolean } = {},
): Promise<{ status: SaveStatus; bytes: number; created: boolean; firstOwn: boolean }> {
  const data = JSON.stringify(resume, storableText);
  const bytes = Buffer.byteLength(data, "utf8");
  if (bytes > MAX_RESUME_BYTES)
    return { status: "too_large", bytes, created: false, firstOwn: false };

  const db = await getDb();
  let created = false;
  let ownBefore = -1;
  const status = await db.transaction(async (tx): Promise<SaveStatus> => {
    if (!(await lockUser(tx, userId))) return "no_user";
    // After the lock, in its own statement: one taken with it would read from before the wait.
    const [checks] = rowsOf<{
      buried: boolean;
      stored: number | null;
      storedSource: string | null;
      total: number;
    }>(
      await tx.execute(sql`
        select
          coalesce((select s.deleted_resumes ? ${resume.id} from ${userSettings} s where s.user_id = ${userId}), false) as buried,
          (select r.updated_at::float8 from ${resumes} r where r.user_id = ${userId} and r.id = ${resume.id}) as stored,
          (select r.data->>'source' from ${resumes} r where r.user_id = ${userId} and r.id = ${resume.id}) as "storedSource",
          (select count(*)::int from ${resumes} r where r.user_id = ${userId}) as total
      `),
    );
    if (checks?.buried) return "deleted";
    const stored = checks?.stored ?? null;
    // The same copy sent twice (a retry, or again as the page closed) is already saved.
    if (stored === resume.updatedAt) return "saved";
    const total = checks?.total ?? 0;
    if (stored === null && total >= MAX_RESUMES_PER_USER) return "limit_reached";
    // Samples get a count of their own, so one never takes Free's slot, and so do Free's tailored copies,
    // which only the ceiling above bounds; a copy changing kind counts as new.
    const slotOf = (source: string | null | undefined) =>
      source === "sample" ? "sample" : tailoredApart && source === "tailored" ? "tailored" : "own";
    const slot = slotOf(resume.source);
    // Only a new copy counts, or one changing kind: counting opens every resume the account has, and most saves are
    // the next few words of one that is there already.
    if (stored === null || slotOf(checks?.storedSource) !== slot) {
      const [kinds] = rowsOf<{ samples: number; tailored: number }>(
        await tx.execute(sql`
          select
            count(*) filter (where r.data->>'source' = 'sample')::int as samples,
            count(*) filter (where r.data->>'source' = 'tailored')::int as tailored
          from ${resumes} r where r.user_id = ${userId}
        `),
      );
      const samples = kinds?.samples ?? 0;
      const tailored = kinds?.tailored ?? 0;
      // Own resumes before this one: not samples and not tailored copies, whatever the plan.
      ownBefore = total - samples - tailored;
      const apart = samples + (tailoredApart ? tailored : 0);
      if (slot === "sample" && samples >= planLimit) return "plan_limit";
      if (slot === "own" && total - apart >= planLimit) return "plan_limit";
    }
    const newer = sql`excluded.updated_at >= ${resumes.updatedAt}`;
    const written = await tx
      .insert(resumes)
      .values({
        userId,
        id: resume.id,
        data: sql`${data}::jsonb`,
        createdAt: now,
        updatedAt: resume.updatedAt,
      })
      .onConflictDoUpdate({
        target: [resumes.userId, resumes.id],
        set: { data: sql`excluded.data`, updatedAt: sql`excluded.updated_at` },
        // With a base, only the copy the edit was made on is replaced, never one it didn't see.
        setWhere: base === undefined ? newer : sql`${newer} and ${resumes.updatedAt} = ${base}`,
      })
      .returning({ id: resumes.id });
    created = stored === null && written.length > 0;
    return written.length > 0 ? "saved" : "stale";
  });
  const own = resume.source !== "sample" && resume.source !== "tailored" && resume.tailor === null;
  return { status, bytes, created, firstOwn: created && own && ownBefore === 0 };
}

// Tombstones past their age or past the newest MAX_TOMBSTONES_PER_USER go whenever the map is written.
function prunedTombstones(map: SQL, now: number): SQL {
  return sql`(select coalesce(jsonb_object_agg(key, value), '{}') from (
    select key, value from jsonb_each(${map}) as t(key, value)
    where (value #>> '{}')::bigint >= ${now - TOMBSTONE_MAX_AGE_MS}
    order by (value #>> '{}')::bigint desc, key desc
    limit ${MAX_TOMBSTONES_PER_USER}
  ) kept)`;
}

// One transaction under the row lock, so no device can restore it in between.
export async function deleteBackup(userId: string, id: string, now = Date.now()): Promise<void> {
  const db = await getDb();
  await db.transaction(async (tx) => {
    if (!(await lockUser(tx, userId))) return;
    const deleted = await tx
      .delete(resumes)
      .where(and(eq(resumes.userId, userId), eq(resumes.id, id)))
      .returning({ id: resumes.id });
    if (deleted.length === 0) return;
    const buried = { [id]: now };
    await tx
      .insert(userSettings)
      .values({ userId, deletedResumes: buried, updatedAt: now })
      .onConflictDoUpdate({
        target: userSettings.userId,
        set: {
          deletedResumes: prunedTombstones(
            sql`coalesce(${userSettings.deletedResumes}, '{}') || ${JSON.stringify(buried)}::jsonb`,
            now,
          ),
        },
      });
  });
}

// Accounts that stopped deleting keep tombstones past their age until this daily pass, in batches.
export async function trimOldTombstones(now: number, limit: number): Promise<number> {
  const db = await getDb();
  const stale = db
    .select({ userId: userSettings.userId })
    .from(userSettings)
    .where(
      sql`exists (select 1 from jsonb_each_text(${userSettings.deletedResumes}) as t(key, value) where t.value::bigint < ${now - TOMBSTONE_MAX_AGE_MS})`,
    )
    .limit(limit);
  const trimmed = await db
    .update(userSettings)
    .set({ deletedResumes: prunedTombstones(sql`${userSettings.deletedResumes}`, now) })
    .where(sql`${userSettings.userId} in ${stale}`)
    .returning({ userId: userSettings.userId });
  return trimmed.length;
}

// jsonb can't hold U+0000 or a lone surrogate, and both can come out of a PDF's text layer.
function storableText(_key: string, value: unknown): unknown {
  return typeof value === "string" ? value.toWellFormed().replaceAll("\u0000", "") : value;
}
