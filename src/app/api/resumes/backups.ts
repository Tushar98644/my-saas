import { and, eq, lt, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { MAX_RESUMES_PER_USER } from "@/config/plans";
import { getDb } from "@/db/client";
import { resumes, userSettings } from "@/db/schema";
import { insertFrom, part, resultRows, together } from "@/db/together";
import { log } from "@/lib/log";
import { type Resume } from "@/features/resume/lib/schema";
import { ResumeSchema } from "@/features/resume/lib/validation";
import { MAX_KNOWN_RESUMES, type KnownResumes } from "@/features/resume/lib/sync/api-types";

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

// One statement is one snapshot: a delete landing mid-request can't list a resume as live and deleted.
export async function listBackups(userId: string, known: KnownResumes = {}): Promise<BackupList> {
  const db = await getDb();
  // A resume at the version in `known` comes back as its id alone, so its data is never read.
  const rows = resultRows<{ kind: string; id: string; data: unknown }>(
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

type Slot = "sample" | "tailored" | "own";

const NO_WRITE = { created: false, firstOwn: false };

// One statement: the next few words of a copy that is there already, and of the same kind, replace it with no lock,
// since no limit applies. Any other save is checked under the account's row lock (public.resume_room), so concurrent
// saves can't pass the limits or slip past a delete; only a new copy counts, so one past planLimit still saves what
// it has.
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
  if (bytes > MAX_RESUME_BYTES) return { status: "too_large", bytes, ...NO_WRITE };

  const { id, source, updatedAt } = resume;
  const newer = sql`excluded.updated_at >= ${resumes.updatedAt}`;
  // Samples get a count of their own, so one never takes Free's slot, and so do Free's tailored copies, which only
  // the ceiling bounds.
  const slot: Slot =
    source === "sample" ? "sample" : tailoredApart && source === "tailored" ? "tailored" : "own";
  const full = {
    sample: sql`samples >= ${planLimit}`,
    tailored: sql`false`,
    own: sql`total - samples - ${tailoredApart ? sql`tailored` : sql`0`} >= ${planLimit}`,
  }[slot];
  const storedSlot = sql`case when stored_kind = 'sample' then 'sample' when ${tailoredApart} and stored_kind = 'tailored' then 'tailored' else 'own' end`;

  const { replaced, checked, written } = await together(await getDb(), {
    replaced: part(
      { id: resumes.id },
      (columns) =>
        sql`update ${resumes} set data = ${data}::jsonb, updated_at = ${updatedAt} where ${and(
          eq(resumes.userId, userId),
          eq(resumes.id, id),
          base === undefined ? sql`false` : eq(resumes.updatedAt, base),
          lt(resumes.updatedAt, updatedAt),
          sql`${resumes.data}->>'source' = ${source}`,
        )} returning ${columns.id}`,
    ),
    checked: part(
      {
        refused: sql<SaveStatus | null>`refused`,
        isNew: sql<boolean>`is_new`,
        // Own resumes before this one: not samples and not tailored copies, whatever the plan.
        ownBefore: sql<number | null>`own_before`,
      },
      () => sql`select case
          when buried then 'deleted'
          -- The same copy sent twice (a retry, or again as the page closed) is already saved.
          when stored = ${updatedAt} then 'saved'
          when stored is null and total >= ${MAX_RESUMES_PER_USER} then 'limit_reached'
          -- A copy changing kind counts as new.
          when (stored is null or ${storedSlot} <> ${slot}) and ${full} then 'plan_limit'
        end, stored is null, total - samples - tailored
        from (select ${userId}::uuid as account where not exists (select from "replaced")) unreplaced,
          public.resume_room(unreplaced.account, ${id}::text, ${source}::text)`,
    ),
    written: insertFrom(resumes, {
      values: { userId, id, data: sql`${data}::jsonb`, createdAt: now, updatedAt },
      from: sql`from "checked" where "refused" is null`,
      conflict: {
        on: [resumes.userId, resumes.id],
        set: { data: sql`excluded.data`, updatedAt: sql`excluded.updated_at` },
        // With a base, only the copy the edit was made on is replaced, never one it didn't see.
        where: base === undefined ? newer : sql`${newer} and ${resumes.updatedAt} = ${base}`,
      },
      returning: { id: resumes.id },
    }),
  });
  if (replaced.length > 0) return { status: "saved", bytes, ...NO_WRITE };
  const [check] = checked;
  if (!check) return { status: "no_user", bytes, ...NO_WRITE };
  if (check.refused) return { status: check.refused, bytes, ...NO_WRITE };
  if (written.length === 0) return { status: "stale", bytes, ...NO_WRITE };
  const own = source !== "sample" && source !== "tailored" && resume.tailor === null;
  return {
    status: "saved",
    bytes,
    created: check.isNew,
    firstOwn: check.isNew && own && check.ownBefore === 0,
  };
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

// Deleted under the account's row lock with its tombstone in the same statement, so no device can restore it in
// between.
export async function deleteBackup(userId: string, id: string, now = Date.now()): Promise<void> {
  const buried = { [id]: now };
  const merged = sql`coalesce(${userSettings.deletedResumes}, '{}') || ${JSON.stringify(buried)}::jsonb`;
  await together(await getDb(), {
    tombstone: insertFrom(userSettings, {
      values: { userId, deletedResumes: buried, updatedAt: now },
      from: sql`from public.drop_resume(${userId}::uuid, ${id}::text) as resume(dropped) where resume.dropped`,
      conflict: {
        on: [userSettings.userId],
        set: { deletedResumes: prunedTombstones(merged, now) },
      },
      returning: { userId: userSettings.userId },
    }),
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
