import { and, eq, lt, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { FREE_SPARE_COPIES, MAX_RESUMES_PER_USER, MAX_TAILORED_COPIES } from "@/config/plans";
import { getDb } from "@/db/client";
import { resumes, usage, userSettings } from "@/db/schema";
import { insertFrom, part, resultRows, selecting, together } from "@/db/together";
import { fail, NO_STORE } from "@/lib/api/respond";
import { log } from "@/lib/log";
import { DAY_MS } from "@/lib/time";
import { type Resume } from "@/features/resume/lib/schema";
import { ResumeSchema } from "@/features/resume/lib/validation";
import {
  MAX_KNOWN_RESUMES,
  RESUMES_HELD,
  type KnownResumes,
  type OlderCopy,
  type ResumeList,
} from "@/features/resume/lib/sync/api-types";

// Deletes leave a tombstone (user_settings.deleted_resumes, id to time), or another device would see the resume missing and upload it again.

export const MAX_RESUME_BYTES = 80 * 1024;
// What one answer carries, under Vercel's 4.5 MB; the browser asks again for the rest.
const MAX_LIST_BYTES = 4_000_000;
export const MAX_DELETED_IDS_LISTED = 500;
export const MAX_TOMBSTONES_PER_USER = 1_000;
export const TOMBSTONE_MAX_AGE_MS = 180 * 24 * 60 * 60 * 1_000;

export const KnownResumesSchema = z.object({
  known: z
    .record(ResumeSchema.shape.id, z.number().int().nonnegative())
    .refine((known) => Object.keys(known).length <= MAX_KNOWN_RESUMES, "Too many resumes."),
});

export type SaveStatus =
  | "saved"
  | "stale"
  | "deleted"
  | "too_large"
  | "limit_reached"
  | "plan_limit"
  | "copies_full"
  | "no_user";

export type BackupList = Required<Omit<ResumeList, "ok">>;

// What a row of the list is: at the version the browser holds, whole, an OlderCopy (past the newest RESUMES_HELD and
// not held here in any version), or left for the next answer (`maxBytes` is spent; the first body always fits).
export type ListedKind = "same" | "resume" | "older" | "more";

// The account's resumes, newest first: POST /api/resumes and POST /api/start send the same. One at the version in
// `known` comes back as its id alone, so its body is never read.
export const listedResumes = (userId: string | SQL, known: KnownResumes, maxBytes: number) => sql`
  select kind, id, updated_at,
    case kind when 'resume' then data when 'older' then jsonb_build_object(
      'id', id, 'title', coalesce(data->>'title', ''), 'updatedAt', updated_at,
      'tailor', jsonb_build_object('jobTitle', '', 'company', '', 'createdAt', created_at)
        || jsonb_strip_nulls(jsonb_build_object(
          'jobTitle', data->'tailor'->'jobTitle', 'company', data->'tailor'->'company',
          'createdAt', data->'tailor'->'createdAt', 'jobUrl', data->'tailor'->'jobUrl',
          'jobId', data->'tailor'->'jobId')),
      'letter', coalesce(data->'tailor'->>'coverLetter', '') <> '') end as data
  from (
    select id, updated_at, created_at, data, n,
      case when kind = 'resume' and nth > 1 and upto > ${maxBytes} then 'more' else kind end as kind
    from (
      select *, count(*) filter (where kind = 'resume') over (order by n) as nth,
        sum(case when kind = 'resume' then octet_length(data::text) else 0 end) over (order by n) as upto
      from (
        select *, case when held = updated_at::float8 then 'same'
          when n > ${RESUMES_HELD} and held is null and data->>'source' = 'tailored' then 'older'
          else 'resume' end as kind
        from (
          select r.id, r.updated_at, r.created_at, r.data,
            (${JSON.stringify(known)}::jsonb ->> r.id)::float8 as held,
            row_number() over (order by r.updated_at desc, r.id asc) as n
          from ${resumes} r where r.user_id = ${userId}
        ) numbered where n <= ${MAX_RESUMES_PER_USER}
      ) sorted
    ) sized
  ) listed order by n`;

// One statement is one snapshot: a delete landing mid-request can't list a resume as live and deleted.
export async function listBackups(
  userId: string,
  known: KnownResumes = {},
  maxBytes = MAX_LIST_BYTES,
): Promise<BackupList> {
  const db = await getDb();
  const rows = resultRows<{ kind: ListedKind | "deleted"; id: string; at: number; data: unknown }>(
    await db.execute(sql`
      select kind, id, updated_at as at, data from (${listedResumes(userId, known, maxBytes)}) live
      union all
      select 'deleted', key, at, null from (
        select t.key, t.value::bigint as at
        from ${userSettings} s, jsonb_each_text(s.deleted_resumes) t
        where s.user_id = ${userId}
        order by 2 desc, 1 desc limit ${MAX_DELETED_IDS_LISTED}
      ) gone
      order by kind, at desc, id
    `),
  );
  const list: BackupList = { resumes: [], deletedIds: [], unchanged: [], older: [], more: false };
  for (const { kind, id, data } of rows) {
    if (kind === "deleted") list.deletedIds.push(id);
    else if (kind === "same") list.unchanged.push(id);
    else if (kind === "older") list.older.push(data as OlderCopy);
    else if (kind === "more") list.more = true;
    else {
      const resume = readBackup(id, data);
      if (resume) list.resumes.push(resume);
    }
  }
  return list;
}

function readBackup(id: string, data: unknown): Resume | null {
  const { data: resume } = ResumeSchema.safeParse(data);
  if (!resume) log.warn("resumes.invalid_row", { resumeId: id });
  return resume ?? null;
}

// One resume whole, for a copy that was only listed.
export async function oneBackup(userId: string, id: string): Promise<Resume | null> {
  const db = await getDb();
  const [row] = await db
    .select({ data: resumes.data })
    .from(resumes)
    .where(and(eq(resumes.userId, userId), eq(resumes.id, id)));
  return row ? readBackup(id, row.data) : null;
}

// How many tailored copies an account keeps, for the statement that signs it in.
export const copyReads = (id: string | SQL<string>) => ({
  copies: part({ count: sql<number>`count(*)::int` }, (row) =>
    selecting
      .select(row)
      .from(resumes)
      .where(and(eq(resumes.userId, id), sql`${resumes.data}->>'source' = 'tailored'`)),
  ),
});

// The answer for a tailored copy with no place left; the tailor route gives it before Otto starts.
export const copiesFull = (): Response =>
  fail(
    "limit_reached",
    `Your account keeps ${MAX_TAILORED_COPIES} tailored copies. Delete some old ones to make room.`,
    429,
    NO_STORE,
    "copies",
  );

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
  free = false,
): Promise<{ status: SaveStatus; bytes: number; created: boolean; firstOwn: boolean }> {
  const data = JSON.stringify(resume, storableText);
  const bytes = Buffer.byteLength(data, "utf8");
  if (bytes > MAX_RESUME_BYTES) return { status: "too_large", bytes, ...NO_WRITE };

  const { id, source, updatedAt } = resume;
  const newer = sql`excluded.updated_at >= ${resumes.updatedAt}`;
  // Samples and tailored copies have counts of their own, so neither ever takes a resume's place.
  const slot: Slot = source === "sample" || source === "tailored" ? source : "own";
  const full = {
    sample: sql`samples >= ${planLimit}`,
    tailored: sql`tailored >= ${MAX_TAILORED_COPIES}`,
    own: sql`total - samples - tailored >= ${planLimit}`,
  }[slot];
  // Free's new copies are checked against the rewrites Otto did for the account (FREE_SPARE_COPIES).
  const unmade =
    free && slot === "tailored"
      ? sql`(select count(*) from ${resumes} where ${resumes.userId} = ${userId} and ${resumes.data}->>'source' = 'tailored'
          and ${resumes.createdAt} > ${now - 31 * DAY_MS}) >= ${FREE_SPARE_COPIES} + (select coalesce(sum(${usage.count}), 0)
          from ${usage} where ${usage.subject} = ${userId} and ${usage.feature} = 'tailor')`
      : sql`false`;
  const storedSlot = sql`case when stored_kind in ('sample', 'tailored') then stored_kind else 'own' end`;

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
          when (stored is null or ${storedSlot} <> ${slot}) and ${full} then ${slot === "tailored" ? "copies_full" : "plan_limit"}
          when (stored is null or ${storedSlot} <> ${slot}) and ${unmade} then 'plan_limit'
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
