import { and, desc, gt, inArray, isNotNull, isNull, lt, sql } from "drizzle-orm";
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

// A migration hashed the keys the same way in SQL, so this must stay as it is.
export const titleId = (key: string) => hash53(key);

export type TitleVector = TitleCode;

export function fromBase64(text: string): TitleVector | null {
  const bytes = Uint8Array.from(Buffer.from(text, "base64"));
  return bytes.length === TITLE_DIMS
    ? encodeTitleVector(new Int8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength))
    : null;
}

export const today = (now: number) => Math.floor(now / DAY_MS);

export const jobTitleSeen = (now: number) =>
  today(now - (TITLE_VECTOR_LIMITS.keepMs - TITLE_VECTOR_LIMITS.jobKeepMs));

// A key's code never changes once stored, so each server keeps those it has read.
const known = new Map<string, TitleVector>();
const absent = new Map<string, number>();
const KNOWN_MAX = 100_000;
const ABSENT_MS = 10 * 60_000;

const unread = (keys: readonly string[]) =>
  [...new Set(keys)].filter(
    (key) => key !== "" && !known.has(key) && Date.now() - (absent.get(key) ?? 0) >= ABSENT_MS,
  );

export const titlesKnown = (keys: readonly string[]): boolean => unread(keys).length === 0;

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

export type TitleVectorRow = [string, string, string[], number[]];

export const TITLE_VECTOR_LIMITS = {
  keepMs: 14 * DAY_MS,
  // A job's title goes this long after it came, once the packs hold its code.
  jobKeepMs: 3 * DAY_MS,
  // Stamps are renewed early, so that two daily runs may fail before a shared title goes.
  sharedJobs: 3,
  sharedKeepMs: 5 * DAY_MS,
  sharedAgainDays: 3,
  sharedChunk: 10_000,
  writeChunk: 500,
  occupations: 3,
} as const;

const BASE64_VECTOR = /^[A-Za-z0-9+/]{342}==$/;

export const titleVectorRowSchema = z.tuple([
  z.string().min(1).max(TITLE_KEY_CHARS),
  z.string().regex(BASE64_VECTOR),
  z.array(z.string().regex(OCCUPATION_CODE)).max(TITLE_VECTOR_LIMITS.occupations),
  z.array(z.number().min(-1).max(1)).max(TITLE_VECTOR_LIMITS.occupations),
]);

export const WAITING_MAX = 200_000;

export function waitingLimit(asked: string | null | undefined): number {
  const limit = Number(asked ?? WAITING_MAX);
  return Number.isInteger(limit) && limit > 0 ? Math.min(limit, WAITING_MAX) : WAITING_MAX;
}

const chunked = <T>(items: readonly T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
    items.slice(i * size, (i + 1) * size),
  );

export function chosenTitlePart(title: string, now: number) {
  const key = title.slice(0, TITLE_KEY_CHARS);
  return insertFrom(titles, {
    values: { id: titleId(key), text: key, seen: today(now) },
    from: sql`from "saved"`,
    conflict: { on: [titles.id], set: { seen: today(now) } },
    returning: { id: titles.id },
  });
}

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

// Only keys already waiting are filled, so a caller can't add titles nobody asked for.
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
  // Once a save, by hash: comparing every pack title with every id was millions of comparisons.
  if (markJobs && filled.length > 0)
    await db.execute(sql`
      update ${jobPacks} set dirty = true
      where not ${jobPacks.dirty} and (${jobPacks.board}, ${jobPacks.part}) in (
        select p.board, p.part from ${jobPacks} p cross join lateral unnest(p.title_ids) as t(id)
        where not p.dirty and t.id = any(${`{${filled.join(",")}}`}::bigint[])
      )`);
  return filled.length;
}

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

// Waiting ids are listed once: asking every part for every old title ran past the step's limit.
export async function pruneTitles(db: Db, now: number): Promise<number> {
  const gone = resultRows<{ id: number }>(
    await db.execute(sql`
      with held as materialized (
        select distinct h.id from ${jobPacks} p cross join lateral unnest(p.title_ids) as h(id)
        where p.uncoded > 0)
      delete from ${titles} t
      where t.seen < ${today(now - TITLE_VECTOR_LIMITS.keepMs)}::integer
        and not exists (select 1 from held where held.id = t.id)
      returning t.id`),
  );
  return gone.length;
}

export async function pruneChosenTitles(db: Db, now: number): Promise<number> {
  const gone = await db
    .delete(titles)
    .where(lt(titles.seen, today(now - TITLE_VECTOR_LIMITS.keepMs)))
    .returning({ id: titles.id });
  return gone.length;
}

export type SharedTitle = [id: number, text: string, code: string];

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
