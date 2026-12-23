import { and, desc, gt, inArray, isNotNull, isNull, lt, notExists, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import { jobPacks, titles } from "@/db/schema";
import { insertFrom, resultRows } from "@/db/together";
import { DAY_MS } from "@/lib/time";
import { hash53, packOccupation } from "../store/codes";
import { noteRead } from "../store/egress";
import type { PackJob } from "../store/packs";
import { encodeTitleVector, TITLE_DIMS, titleCodeFrom, type TitleCode } from "./title-code";
import { OCCUPATION_CODE } from "../types";

// JobBERT-v2 title vectors (scripts/matching/title-vectors.py), stored in titles as 64-byte codes (title-code.ts).
export { TITLE_DIMS };
export const TITLE_KEY_CHARS = 120;

const GENDER = /\(\s*(?:[mwfdhx]\s*\/\s*)+[mwfdhx]\s*\)|\(\s*all genders?\s*\)/giu;
const ENTITY = /&(?:amp|nbsp|#39|quot);/g;
const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&nbsp;": " ",
  "&#39;": "'",
  "&quot;": '"',
};

// One key per way a title is written, so a title is embedded once however many jobs carry it.
export function titleVectorKey(title: string): string {
  return title
    .replace(ENTITY, (entity) => ENTITIES[entity] ?? entity)
    .replace(GENDER, " ")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, TITLE_KEY_CHARS);
}

// titles.id: the migration that made the table hashed keys the same way in SQL.
export const titleId = (key: string) => hash53(key);

export type TitleVector = TitleCode;

export function fromBase64(text: string): TitleVector | null {
  const bytes = Uint8Array.from(Buffer.from(text, "base64"));
  return bytes.length === TITLE_DIMS
    ? encodeTitleVector(new Int8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength))
    : null;
}

export const today = (now: number) => Math.floor(now / DAY_MS);

// The stamp a job's title gets when first stored (TITLE_VECTOR_LIMITS.jobKeepMs).
export const jobTitleSeen = (now: number) =>
  today(now - (TITLE_VECTOR_LIMITS.keepMs - TITLE_VECTOR_LIMITS.jobKeepMs));

// A key's code never changes once stored, so each server keeps those it has read. One without a code is asked for
// again after a while.
const known = new Map<string, TitleVector>();
const absent = new Map<string, number>();
const KNOWN_MAX = 100_000;
const ABSENT_MS = 10 * 60_000;

const unread = (keys: readonly string[]) =>
  [...new Set(keys)].filter(
    (key) => key !== "" && !known.has(key) && Date.now() - (absent.get(key) ?? 0) >= ABSENT_MS,
  );

// Whether readTitleVectors would answer these without the database.
export const titlesKnown = (keys: readonly string[]): boolean => unread(keys).length === 0;

// Keeps what a statement found for the asked ids (each with its key).
export function noteTitleCodes(
  asked: ReadonlyMap<number, string>,
  rows: readonly { id: number; code: Uint8Array | null }[],
): void {
  if (known.size + rows.length > KNOWN_MAX) known.clear();
  if (absent.size + asked.size > KNOWN_MAX) absent.clear();
  for (const key of asked.values()) absent.set(key, Date.now());
  for (const row of rows) {
    const key = asked.get(row.id);
    const vector = titleCodeFrom(row.code);
    if (!key || !vector) continue;
    absent.delete(key);
    known.set(key, vector);
  }
}

export async function readTitleVectors(
  db: Db,
  keys: readonly string[],
): Promise<Map<string, TitleVector>> {
  const missing = new Map(unread(keys).map((key) => [titleId(key), key]));
  if (missing.size > 0) {
    noteTitleCodes(
      missing,
      await db
        .select({ id: titles.id, code: titles.code })
        .from(titles)
        .where(and(inArray(titles.id, [...missing.keys()]), isNotNull(titles.code))),
    );
  }
  return new Map(
    [...new Set(keys)].flatMap((key) => {
      const vector = known.get(key);
      return vector ? [[key, vector]] : [];
    }),
  );
}

// As scripts/matching/title-vectors.py writes it: key, base64 int8 vector, nearest occupations and their
// similarities.
export type TitleVectorRow = [string, string, string[], number[]];

export const TITLE_VECTOR_LIMITS = {
  // Keys a person chose, kept this long after they last chose them; a job's are kept while it's open. A job's key
  // is stamped once, when first stored, so this is also how long a closed job's title lingers: 14 days, not 30
  // (2026-12-18: 200K titles for 123K open jobs, most left by the daily trim-and-re-add of the old 150K cap).
  keepMs: 14 * DAY_MS,
  // A title a job brought is stamped as if chosen this much before keepMs runs out: once the packs hold its code (no
  // part packed before it had one carries it) it goes 3 days after it came, so titles holds about 3 days of new
  // jobs' titles, not every open job's (2026-12-18). A person choosing it stamps it today again. While listings is
  // there a title stays as long as a listing carries it, whatever the stamp.
  jobKeepMs: 3 * DAY_MS,
  // The app's database gets the titles this many open jobs carry (shareTitles): 61,940 of 1,159,179 on 2026-12-23,
  // when 86% had one job. Each is stamped to stay sharedKeepMs, and again every sharedAgainDays while still common:
  // two daily runs may fail before one goes.
  sharedJobs: 3,
  sharedKeepMs: 5 * DAY_MS,
  sharedAgainDays: 3,
  sharedChunk: 10_000,
  writeChunk: 500,
  occupations: 3,
} as const;

const BASE64_VECTOR = /^[A-Za-z0-9+/]{342}==$/;

// One row of scripts/matching/title-vectors.py's output, checked by the daily workflow's runner step
// (title-vectors-ci.ts) before anything is saved.
export const titleVectorRowSchema = z.tuple([
  z.string().min(1).max(TITLE_KEY_CHARS),
  z.string().regex(BASE64_VECTOR),
  z.array(z.string().regex(OCCUPATION_CODE)).max(TITLE_VECTOR_LIMITS.occupations),
  z.array(z.number().min(-1).max(1)).max(TITLE_VECTOR_LIMITS.occupations),
]);

// The most titles one ask lists: far over a day's new ones.
export const WAITING_MAX = 200_000;

// How many waiting titles to list: a whole number from 1 up to WAITING_MAX, else the most.
export function waitingLimit(asked: string | null | undefined): number {
  const limit = Number(asked ?? WAITING_MAX);
  return Number.isInteger(limit) && limit > 0 ? Math.min(limit, WAITING_MAX) : WAITING_MAX;
}

const chunked = <T>(items: readonly T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
    items.slice(i * size, (i + 1) * size),
  );

// A person's chosen role, waiting to be embedded; choosing it again keeps it from being pruned. Written with the
// settings that name it (saveSettings `also`).
export function chosenTitlePart(title: string, now: number) {
  const key = title.slice(0, TITLE_KEY_CHARS);
  return insertFrom(titles, {
    values: { id: titleId(key), text: key, seen: today(now) },
    from: sql`from "saved"`,
    conflict: { on: [titles.id], set: { seen: today(now) } },
    returning: { id: titles.id },
  });
}

// The keys still waiting for a code, newest first.
export async function waitingTitles(db: Db, limit: number): Promise<string[]> {
  const rows = noteRead(
    await db
      .select({ text: titles.text })
      .from(titles)
      .where(isNull(titles.code))
      .orderBy(desc(titles.seen), titles.id)
      .limit(limit),
  );
  return [...new Set(rows.map((row) => titleVectorKey(row.text)))].filter(Boolean);
}

const similarity = (value: unknown) => Math.max(-1, Math.min(1, Number(value) || 0));

// Only keys already waiting are filled, so a caller can't add titles nobody asked for. markJobs: false for the app's
// database once the jobs live in the workflow's own (people's chosen titles only, no job_packs to mark).
export async function saveTitleVectors(
  db: Db,
  rows: readonly TitleVectorRow[],
  { markJobs = true }: { markJobs?: boolean } = {},
): Promise<number> {
  const valid = rows.flatMap(([key, encoded, occs, sims]) => {
    const code = fromBase64(encoded);
    if (!code || !occs.every((occ) => OCCUPATION_CODE.test(occ))) return [];
    const occ = packOccupation(occs[0]);
    return [
      {
        id: titleId(key),
        code: Buffer.from(code.buffer, code.byteOffset, code.length),
        occ: occ || null,
        sim: occ ? Math.round(similarity(sims[0]) * 10_000) : null,
      },
    ];
  });
  absent.clear();
  const filled: number[] = [];
  for (const part of chunked(valid, TITLE_VECTOR_LIMITS.writeChunk)) {
    const updated = await db
      .update(titles)
      .set({ code: sql`v.code`, occ: sql`v.occ`, sim: sql`v.sim` })
      .from(
        sql`(values ${sql.join(
          part.map(
            (row) =>
              sql`(${row.id}::bigint, ${row.code}::bytea, ${row.occ}::integer, ${row.sim}::smallint)`,
          ),
          sql`, `,
        )}) as v(id, code, occ, sim)`,
      )
      .where(sql`${titles.id} = v.id`)
      .returning({ id: titles.id });
    filled.push(...updated.map((row) => row.id));
  }
  // A title's code and nearest occupation (which may name its jobs' kind, match-index.ts) reach its jobs when the next
  // build settles their boards again. Once a save, each pack's titles looked up by hash: "title_ids && the filled ids"
  // compared every pack title with every id, 4 times a round, millions of comparisons each (2026-12-21).
  if (markJobs && filled.length > 0)
    await db.execute(sql`
      update ${jobPacks} set dirty = true
      where not ${jobPacks.dirty} and (${jobPacks.board}, ${jobPacks.part}) in (
        select p.board, p.part from ${jobPacks} p cross join lateral unnest(p.title_ids) as t(id)
        where not p.dirty and t.id = any(${`{${filled.join(",")}}`}::bigint[])
      )`);
  return filled.length;
}

// Vectors kept from title_vectors (256 bytes) become 64-byte codes, a batch a transaction, until `until`.
export async function recodeTitles(db: Db, until: number): Promise<number> {
  let after = -1;
  let recoded = 0;
  while (Date.now() < until) {
    const done = await db.transaction(async (tx) => {
      await tx.execute(sql`set local statement_timeout = '120s'`);
      const rows = await tx
        .select({ id: titles.id, code: titles.code })
        .from(titles)
        .where(and(gt(titles.id, after), sql`octet_length(${titles.code}) = ${TITLE_DIMS}`))
        .orderBy(titles.id)
        .limit(TITLE_VECTOR_LIMITS.writeChunk);
      const last = rows.at(-1);
      if (!last) return 0;
      after = last.id;
      const values = rows.flatMap((row) => {
        const code = titleCodeFrom(row.code);
        return code ? [sql`(${row.id}::bigint, ${Buffer.from(code)}::bytea)`] : [];
      });
      if (values.length > 0) {
        await tx
          .update(titles)
          .set({ code: sql`v.code` })
          .from(sql`(values ${sql.join(values, sql`, `)}) as v(id, code)`)
          .where(sql`${titles.id} = v.id`);
      }
      return rows.length;
    });
    if (done === 0) break;
    recoded += done;
  }
  return recoded;
}

// A title no listing carries and nobody chose for 14 days goes. Once listings is dropped the packs hold each job's
// title text and code, so a title goes after 14 days unless a part packed before it had a code still carries it.
export async function pruneTitles(db: Db, now: number): Promise<number> {
  const gone = await db
    .delete(titles)
    .where(
      and(
        lt(titles.seen, today(now - TITLE_VECTOR_LIMITS.keepMs)),
        notExists(
          db
            .select({ one: sql`1` })
            .from(jobPacks)
            .where(sql`${jobPacks.uncoded} > 0 and ${titles.id} = any(${jobPacks.titleIds})`),
        ),
      ),
    )
    .returning({ id: titles.id });
  return gone.length;
}

// The app's database once the jobs live in the workflow's own (docs/job-files.md): it keeps the titles people chose,
// each until 14 days after they last chose it, and the common job titles, each until its stamp (shareTitles) runs out.
export async function pruneChosenTitles(db: Db, now: number): Promise<number> {
  const gone = await db
    .delete(titles)
    .where(lt(titles.seen, today(now - TITLE_VECTOR_LIMITS.keepMs)))
    .returning({ id: titles.id });
  return gone.length;
}

// A title key's id, text and code (base64), as shareTitles sends them.
export type SharedTitle = [id: number, text: string, code: string];

// The titles at least sharedJobs of these jobs carry, once each. The export counts them, as it holds every open job
// with its code: titles has only the last few days', and each part names only those still waiting.
export function commonTitles(
  jobs: readonly Pick<PackJob, "tid" | "title" | "code">[],
): SharedTitle[] {
  const carried = new Map<number, number>();
  const common: SharedTitle[] = [];
  for (const { tid, title, code } of jobs) {
    if (!code?.length) continue;
    const count = (carried.get(tid) ?? 0) + 1;
    carried.set(tid, count);
    if (count !== TITLE_VECTOR_LIMITS.sharedJobs) continue;
    // A cut can split an emoji, which JSON in Postgres refuses. Base64, so the part's bytes aren't kept.
    const text = titleVectorKey(title).toWellFormed();
    common.push([tid, text, Buffer.from(code).toString("base64")]);
  }
  return common;
}

// Gives the app's database the common titles' codes (docs/job-files.md): a résumé title read in semantic.ts finds its
// code there, and a person's chosen title among them needs no embedding. Writes only new keys, keys still waiting and
// stamps about to run out; a code already there, or a later stamp (a person's), stays. Answers how many it wrote.
export async function shareTitles(
  db: Db,
  common: readonly SharedTitle[],
  now: number,
): Promise<number> {
  const { keepMs, sharedKeepMs, sharedAgainDays, sharedChunk } = TITLE_VECTOR_LIMITS;
  const seen = today(now - (keepMs - sharedKeepMs));
  let written = 0;
  for (const part of chunked(common, sharedChunk)) {
    const [row] = resultRows<{ n: number }>(
      await db.execute(sql`
        with written as (
          insert into ${titles} as t (id, text, code, seen)
          select (x->>0)::bigint, x->>1, decode(x->>2, 'base64'), ${seen}::integer
          from jsonb_array_elements(${JSON.stringify(part)}::jsonb) x
          on conflict (id) do update
          set code = coalesce(t.code, excluded.code), seen = greatest(t.seen, excluded.seen)
          where t.code is null or t.seen <= ${seen - sharedAgainDays}::integer
          returning 1
        )
        select count(*)::integer as n from written`),
    );
    written += row?.n ?? 0;
  }
  return written;
}
