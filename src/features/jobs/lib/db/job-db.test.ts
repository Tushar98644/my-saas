import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { titles } from "@/db/schema";
import { buildDatabase, MIGRATIONS_TIMEOUT_MS } from "@/db/test-template";
import { resetDb } from "@/features/auth/lib/test-helpers";
import { parseTitleVectorsStep } from "@/features/jobs/lib/match/title-vectors-ci";
import {
  commonTitles,
  pruneChosenTitles,
  shareTitles,
  titleId,
  titleVectorKey,
  today,
} from "@/features/jobs/lib/match/title-vectors";
import { BucketFullError } from "@/features/jobs/lib/files/sink";
import { DROP_SQL } from "../../../../../scripts/db/jobs-cutover";
import { packDir, settleDir, unpackTo } from "./archive";
import { copyJobTables, copyOutSql, JOB_TABLES } from "./bootstrap";
import {
  fetchState,
  folderStateStore,
  POINTER_KEY,
  readPointer,
  saveState,
  STATE_PREFIX,
} from "./state";

const NOW = Date.UTC(2026, 11, 18, 6);
const DAY = 86_400_000;
let scratch = "";

beforeAll(async () => {
  scratch = await mkdtemp(path.join(tmpdir(), "job-db-test-"));
});
afterAll(() => rm(scratch, { recursive: true, force: true }));

describe("job database state in R2", () => {
  it("writes the archive before the pointer, keeps the last 2 and counts runs", async () => {
    const store = folderStateStore(path.join(scratch, "store-a"));
    const save = (n: number, runs: number, bootstrap = false) =>
      saveState(store, Buffer.from(`archive ${n}`), {
        now: NOW + n * DAY,
        run: `r${n}`,
        runs,
        bootstrap,
      });
    await save(0, 0, true);
    const first = await readPointer(store);
    expect(first).toMatchObject({ runs: 0, previous: [], bootstrappedAt: NOW });
    for (let n = 1; n <= 4; n++) await save(n, n);
    const pointer = (await readPointer(store))!;
    expect(pointer.runs).toBe(4);
    expect(pointer.bootstrappedAt).toBe(NOW);
    expect(pointer.previous.map((item) => item.key)).toHaveLength(1);
    const held = (await store.list(STATE_PREFIX)).map((item) => item.key).sort();
    expect(held).toEqual(
      [POINTER_KEY, pointer.key, ...pointer.previous.map((item) => item.key)].sort(),
    );
    const { bytes, entry } = await fetchState(store);
    expect(bytes.toString()).toBe("archive 4");
    expect(entry.key).toBe(pointer.key);
  });

  it("restores the archive before when the newest doesn't match its checksum", async () => {
    const dir = path.join(scratch, "store-b");
    const store = folderStateStore(dir);
    await saveState(store, Buffer.from("old"), { now: NOW, run: "a", runs: 0, bootstrap: true });
    await saveState(store, Buffer.from("new"), {
      now: NOW + DAY,
      run: "b",
      runs: 1,
      bootstrap: false,
    });
    const pointer = (await readPointer(store))!;
    await writeFile(path.join(dir, ...pointer.key.split("/")), "bad");
    const lines: string[] = [];
    const { bytes } = await fetchState(store, (line) => lines.push(line));
    expect(bytes.toString()).toBe("old");
    expect(lines.join("\n")).toMatch(/checksum/);
  });

  it("refuses with no pointer, and writes nothing past the bucket guard", async () => {
    const store = folderStateStore(path.join(scratch, "store-c"));
    await expect(fetchState(store)).rejects.toThrow(/bootstrap_job_db/);
    await expect(
      saveState(store, Buffer.alloc(200), { now: NOW, run: "a", runs: 0, bootstrap: true }, 100),
    ).rejects.toBeInstanceOf(BucketFullError);
    expect(await store.list("")).toEqual([]);
  });
});

describe("job database folder", () => {
  it("settles, packs and unpacks a PGlite folder with its rows", async () => {
    const dir = path.join(scratch, "db");
    const client = new PGlite(dir);
    await client.exec("create table t (id int primary key, v text)");
    await client.exec("insert into t select n, repeat('x', 50) from generate_series(1, 2000) n");
    await client.exec("delete from t where id % 2 = 0");
    await client.close();
    expect((await settleDir(dir)).mb).toBeGreaterThan(0);
    const archive = await packDir(dir);
    const restored = path.join(scratch, "restored");
    await unpackTo(archive, restored);
    const again = new PGlite(restored);
    const { rows } = await again.query<{ n: number }>("select count(*)::int as n from t");
    await again.close();
    expect(rows[0]?.n).toBe(1000);
  });

  it("gives back the space each day's rewritten rows leave behind", async () => {
    const dir = path.join(scratch, "rewritten");
    const client = new PGlite(dir);
    await client.exec("create table t (id int primary key, v text)");
    await client.exec("alter table t alter column v set storage external");
    for (let day = 0; day < 20; day++)
      await client.exec(
        `insert into t select n, repeat(md5((n + ${day})::text), 200) from generate_series(1, 200) n
         on conflict (id) do update set v = excluded.v`,
      );
    const { rows } = await client.query<{ mb: number }>(
      "select pg_database_size(current_database()) / 1048576.0 as mb",
    );
    await client.close();
    const before = Number(rows[0]?.mb);
    const after = (await settleDir(dir)).mb;
    expect(before - after).toBeGreaterThan(15);
  });
});

describe("bootstrap copy", () => {
  it(
    "copies every job table with COPY binary and moves the sequences on",
    async () => {
      const source = await buildDatabase();
      const target = await buildDatabase();
      await source.exec(`insert into public.job_boards (source, token, id, company)
        select 'greenhouse', 'b' || n, n, 'Co ' || n from generate_series(1, 30) n`);
      await source.exec(`insert into public.titles (id, text, code, occ, sim, seen)
        select n, 'title ' || n, decode(repeat('01', 64), 'hex'), 0, 0, 20000 from generate_series(1, 50) n`);
      // A job with no skills: COPY binary can't read an empty int2vector back.
      await source.exec(`insert into public.job_packs (board, part, lo, n, sig, skills, cold)
        values (1, 0, 1, 3, 1, array['3 5', '', '7']::text[]::int2vector[], ''), (2, 0, 1, 0, 1, '{}', '')`);
      const copied = await copyJobTables(async (table, columns) => {
        const result = await source.query(
          copyOutSql(table, columns).replace("to stdout", "to '/dev/blob'"),
        );
        return new Uint8Array(await result.blob!.arrayBuffer());
      }, target);
      expect(Object.keys(copied.rows)).toEqual([...JOB_TABLES]);
      expect(copied.rows.job_boards).toBe(30);
      expect(copied.rows.titles).toBe(50);
      const packs = await target.query<{ skills: string[]; one: number[] }>(
        "select skills::text[] as skills, skills[2]::smallint[] as one from public.job_packs order by board",
      );
      expect(packs.rows).toEqual([
        { skills: ["3 5", "", "7"], one: [] },
        { skills: [], one: null },
      ]);
      const { rows } = await target.query<{ id: number }>(
        "insert into public.job_boards (source, token, company) values ('lever', 'next', 'Next') returning id",
      );
      expect(rows[0]?.id).toBe(31);
      await source.close();
      await target.close();
    },
    MIGRATIONS_TIMEOUT_MS * 2,
  );
});

describe("drop migration", () => {
  it(
    "does nothing on a PGlite, raises where files never served the jobs, and drops empty tables",
    async () => {
      const client = await buildDatabase();
      await client.exec(DROP_SQL);
      const kept = await client.query("select to_regclass('public.job_packs') as t");
      expect((kept.rows[0] as { t: string | null }).t).toBe("job_packs");
      await client.exec("select set_config('otto.keep_job_tables', '', false)");
      await client.exec(`insert into public.job_packs (board, part, lo, n, sig, skills, cold)
        values (1, 0, 1, 0, 1, '{}', '')`);
      await expect(client.exec(DROP_SQL)).rejects.toThrow(/not served/);
      await client.exec("delete from public.job_packs");
      await client.exec(DROP_SQL);
      const gone = await client.query("select to_regclass('public.job_packs') as t");
      expect((gone.rows[0] as { t: string | null }).t).toBeNull();
      await client.close();
    },
    MIGRATIONS_TIMEOUT_MS,
  );
});

describe("common titles migration", () => {
  it(
    "leaves the titles where the jobs live, and only people's own in the app's database",
    async () => {
      const file = "supabase/migrations/20261223120000_common_titles_only.sql";
      const migration = await readFile(file, "utf8");
      const client = await buildDatabase();
      const day = today(Date.now());
      const moved = Date.UTC(2026, 11, 19) / DAY;
      const user = "00000000-0000-4000-8000-000000000001";
      await client.exec(`insert into auth.users (id, email) values ('${user}', 'a@example.com');
        insert into public.users (id, email, created_at, updated_at) values ('${user}', 'a@example.com', 0, 0);
        insert into public.user_settings (user_id, target_title, updated_at) values ('${user}', ' Saved Role', 0);
        insert into public.titles (id, text, code, seen) values
          (1, 'copied', decode(repeat('01', 64), 'hex'), ${day - 11}), (2, 'copied before', decode(repeat('01', 64), 'hex'), ${moved}),
          (3, 'chosen', decode(repeat('03', 64), 'hex'), ${day}), (4, 'chosen waiting', null, ${day}),
          (5, 'saved role', decode(repeat('05', 64), 'hex'), ${day - 12})`);
      const run = async () => {
        await client.exec(migration);
        const { rows } = await client.query<{ id: number }>(
          "select id from public.titles order by id",
        );
        return rows.map((row) => row.id);
      };
      expect(await run()).toEqual([1, 2, 3, 4, 5]);
      await client.exec("select set_config('otto.keep_job_tables', '', false)");
      expect(await run()).toEqual([1, 2, 3, 4, 5]);
      await client.exec(DROP_SQL);
      expect(await run()).toEqual([3, 4, 5]);
      const { rows } = await client.query(
        "select text, code, seen from public.titles where id = 3",
      );
      expect(rows).toEqual([{ text: "chosen", code: new Uint8Array(64).fill(3), seen: day }]);
      await client.close();
    },
    MIGRATIONS_TIMEOUT_MS,
  );
});

describe("people's titles in the app's database", () => {
  it("parses the --app steps", () => {
    expect(parseTitleVectorsStep(["waiting", "p.json", "--limit", "20", "--app"])).toEqual({
      step: "waiting",
      out: "p.json",
      limit: 20,
      app: true,
    });
    expect(parseTitleVectorsStep(["save", "v.json", "--app"])).toEqual({
      step: "save",
      file: "v.json",
      app: true,
    });
    expect(parseTitleVectorsStep(["prune", "--app"])).toEqual({ step: "prune", app: true });
    expect(parseTitleVectorsStep(["prune"])).toBeNull();
    expect(parseTitleVectorsStep(["rebuild", "--app"])).toBeNull();
  });

  it("counts the titles at least 3 coded jobs carry", () => {
    const job = (title: string, code: Uint8Array | null = Buffer.alloc(64, 1)) => ({
      tid: titleId(titleVectorKey(title)),
      title,
      code,
    });
    const long = `${"a".repeat(119)}😀`;
    const common = commonTitles([
      ...["Baker", "Cook", "BAKER (m/w/d)", "Cook", "baker", "Baker"].map((title) => job(title)),
      ...[job("Clerk", null), job("Clerk"), job("Clerk")],
      ...[long, long, long].map((title) => job(title)),
    ]);
    const code = Buffer.alloc(64, 1).toString("base64");
    expect(common).toEqual([
      [titleId("baker"), "baker", code],
      [titleId(titleVectorKey(long)), `${"a".repeat(119)}\ufffd`, code],
    ]);
  });

  it("shares common titles, leaves people's as they are, and lets go of those no longer common", async () => {
    await resetDb();
    const db = await getDb();
    const code = (byte: number) => Buffer.alloc(64, byte);
    await db.insert(titles).values([
      { id: 1, text: "chosen waiting", seen: today(NOW) },
      { id: 2, text: "chosen coded", code: code(2), seen: today(NOW) },
      { id: 3, text: "old choice", seen: today(NOW - 20 * DAY) },
    ]);
    const common = [1, 2, 4, 5].map((id): [number, string, string] => [
      id,
      id === 5 ? `${"a".repeat(119)}\ufffd` : `title "${id}"`,
      code(9).toString("base64"),
    ]);
    const rows = async () =>
      new Map((await db.select().from(titles)).map((row) => [row.id, { ...row }]));
    expect(await shareTitles(db, common, NOW)).toBe(3);
    const first = await rows();
    expect(first.get(1)).toMatchObject({ text: "chosen waiting", seen: today(NOW) });
    expect(first.get(1)?.code?.[0]).toBe(9);
    expect(first.get(2)?.code?.[0]).toBe(2);
    expect(first.get(4)).toMatchObject({ text: 'title "4"', seen: today(NOW - 9 * DAY) });
    expect(await pruneChosenTitles(db, NOW)).toBe(1);

    // Nothing is written again until a stamp is 3 days old; title 5 is no longer common.
    const still = common.slice(0, 3);
    for (const [day, written] of [
      [1, 0],
      [2, 0],
      [3, 1],
      [5, 0],
    ] as const) {
      expect(await pruneChosenTitles(db, NOW + day * DAY)).toBe(0);
      expect(await shareTitles(db, still, NOW + day * DAY)).toBe(written);
    }
    expect(await pruneChosenTitles(db, NOW + 6 * DAY)).toBe(1);
    const last = await rows();
    expect([...last.keys()].sort()).toEqual([1, 2, 4]);
    expect(last.get(2)).toEqual(first.get(2));
    // A person's stamp grows once it runs out, never shrinks.
    expect(await shareTitles(db, still, NOW + 12 * DAY)).toBe(3);
    expect((await rows()).get(2)).toMatchObject({ seen: today(NOW + 3 * DAY) });
  });
});
