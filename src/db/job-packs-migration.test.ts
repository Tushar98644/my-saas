import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, describe, expect, it } from "vitest";
import { listingId, publicJobId, toMinutes } from "@/lib/job-feed/codes";
import { historyFor, historyRows } from "@/lib/job-feed/history";
import { jobIdsByUrl, jobsByIds, searchDocs } from "@/lib/job-feed/packs";
import { listingRows, listSavedJobs } from "@/lib/job-feed/records";
import { saveJobs } from "@/lib/job-feed/store";
import { titleId } from "@/lib/job-feed/title-vectors";
import type { Db } from "./client";
import { LOCAL_ONLY_DDL } from "./local-schema";
import { readMigrations } from "./migration-files";
import { PGLITE_EXTENSIONS } from "./pglite-extensions";
import * as schema from "./schema";
import { MIGRATIONS_TIMEOUT_MS } from "./test-template";

const VERSION = "20261218130000";
const NOW = Date.now();
const DAY = 24 * 60 * 60 * 1_000;
const CODE = "ab".repeat(64);

describe("job packs migration", { timeout: MIGRATIONS_TIMEOUT_MS }, () => {
  const client = new PGlite({ extensions: PGLITE_EXTENSIONS });
  const db = drizzle(client, { schema }) as unknown as Db;
  afterAll(() => client.close());

  it("moves every listing into the packs, drops listings, and keeps saved jobs, links, history and search", async () => {
    await client.exec(LOCAL_ONLY_DDL);
    const migrations = readMigrations();
    for (const migration of migrations.filter((m) => m.version < VERSION))
      await client.exec(migration.sql);

    const user = crypto.randomUUID();
    await client.query("insert into auth.users (id, email) values ($1, 'ada@example.com')", [user]);
    await client.query(
      "insert into public.users (id, email, created_at, updated_at) values ($1, 'ada@example.com', 1, 1)",
      [user],
    );
    await client.exec(`
      insert into public.job_boards (source, token, company, url_template) values
        ('greenhouse', 'acme', 'Acme', 'https://job-boards.greenhouse.io/acme/jobs/{id}'),
        ('himalayas', 'feed', '', '');
      insert into public.skills (skill, sid, updated_at) values ('Go', 1, 1), ('PostgreSQL', 2, 1);`);
    const boards = new Map(
      (
        await client.query<{ token: string; id: number }>("select token, id from public.job_boards")
      ).rows.map((row) => [row.token, row.id]),
    );
    const acme = boards.get("acme")!;
    const feed = boards.get("feed")!;
    const posted = toMinutes(NOW - 2 * DAY);
    // An opening in Berlin with a copy in London (cities 2950159, 2643743), a job keeping its own link, and a feed
    // job with a post stored as text before post_br.
    const rows = [
      { board: acme, ext: "1", flags: 4 | 32 | 4096, city: 2950159, location: "Berlin, Germany" },
      { board: acme, ext: "2", flags: 16, city: 2643743, location: "London, United Kingdom" },
      {
        board: acme,
        ext: "3",
        flags: 4,
        city: 0,
        location: "Remote (Hybrid)",
        url: "https://acme.example/careers/3",
        grp: 2,
      },
      {
        board: feed,
        ext: "https://himalayas.app/jobs/writer",
        flags: 4 | 1,
        city: 0,
        location: "Anywhere",
        post: "Write the docs.",
        grp: 3,
      },
    ].map((row, i) => ({
      id: listingId(row.board, row.ext),
      title: titleId("backend engineer"),
      dedupe: 1000 + i,
      posted,
      seen: posted + 10,
      valid: 0,
      grp: row.grp ?? 1,
      hash: 77 + i,
      occ: 150_125_200,
      board: row.board,
      level: 3,
      family: 1,
      min_years: 2,
      flags: row.flags,
      missed: i === 2 ? 1 : 0,
      ext: row.ext,
      title_text: i === 2 ? "Backend Engineer (Payments)" : "",
      location: row.location,
      places: "DE",
      oplaces: i === 0 ? "DE GB" : "",
      company: "",
      url: row.url ?? "",
      facts: "",
      skills: [1, 2],
      post: row.post ?? "",
      city: row.city,
      search: i === 1 ? "" : `backend engineer acme go postgresql ${i}`,
      post_br: "\\x",
    }));
    await client.query(
      "insert into public.listings select * from json_populate_recordset(null::public.listings, $1)",
      [JSON.stringify(rows)],
    );
    await client.query(
      "insert into public.titles (id, text, code, occ, sim, seen) values ($1, 'Backend Engineer', $2, 150125200, 9100, 1)",
      [titleId("backend engineer"), Buffer.from(CODE, "hex")],
    );
    const ids = rows.map((row) => row.id);
    await client.query(
      "insert into public.job_history (dedupe, listing, first, last, posts) values (1000, $1, $2, $2, 3)",
      [ids[0], posted - 100],
    );
    await client.query(
      "insert into public.saved_jobs (user_id, job_id, saved_at) values ($1, $2, 1), ($1, $3, 2)",
      [user, publicJobId(ids[0]!), publicJobId(ids[3]!)],
    );

    const target = migrations.find((m) => m.version === VERSION)!;
    expect(target.transaction).toBe(true);
    await client.exec(target.sql);
    for (const migration of migrations.filter((m) => m.version > VERSION))
      await client.exec(migration.sql);

    const { rows: gone } = await client.query<{ listings: string | null }>(
      "select to_regclass('public.listings')::text as listings",
    );
    expect(gone).toEqual([{ listings: null }]);

    // The hot rows are listings' rows, copies too.
    const { rows: hot } = await client.query<{
      id: string;
      flags: number;
      city: number;
      family: number;
      level: number;
      min_years: number;
      posted: number;
      seen: number;
      copy_cities: string;
      search: string;
    }>(
      `select id::text, flags, city, family, level, min_years, posted, seen, copy_cities, search
       from public.packed_jobs order by id`,
    );
    expect(hot).toHaveLength(4);
    const byId = new Map(hot.map((row) => [Number(row.id), row]));
    // Family, level and years come apart from the one facts int; the date is least(posted, seen).
    expect(byId.get(ids[0]!)).toMatchObject({
      copy_cities: "2643743",
      flags: 4 | 32 | 4096,
      family: 1,
      level: 3,
      min_years: 2,
      posted,
      seen: posted,
    });
    expect(byId.get(ids[1]!)!.flags & 16).toBe(16);
    // The hybrid mark rides in the hot flags only.
    expect(byId.get(ids[2]!)!.flags & 8192).toBe(8192);
    // Every part waits for the first build.
    // Every title has its code, so titles may let them go; no job says when it closes.
    const { rows: dirty } = await client.query(
      "select board, dirty, title_ids, uncoded, expires from public.job_packs order by board",
    );
    expect(dirty).toEqual([
      { board: acme, dirty: true, title_ids: [], uncoded: 0, expires: 0 },
      { board: feed, dirty: true, title_ids: [], uncoded: 0, expires: 0 },
    ]);

    // Every field comes back from cold as listings held it, the title's code with it.
    const jobs = new Map((await jobsByIds(db, ids)).map((job) => [job.id, job]));
    expect(jobs.get(ids[2]!)).toMatchObject({
      ext: "3",
      title: "Backend Engineer (Payments)",
      url: "https://acme.example/careers/3",
      posted,
      seen: posted + 10,
      dedupe: 1002,
      hash: 79,
      skills: [1, 2],
      missed: 1,
    });
    expect(Buffer.from(jobs.get(ids[0]!)!.code!).toString("hex")).toBe(CODE);
    expect(jobs.get(ids[0]!)).toMatchObject({ title: "Backend Engineer", oplaces: "DE GB" });

    // Pages read them; a pasted link finds its job; a feed's old text post survives.
    const read = new Map((await listingRows(db, ids)).map((row) => [row.listing, row]));
    expect(read.get(ids[0]!)).toMatchObject({
      url: "https://job-boards.greenhouse.io/acme/jobs/1",
      keywords: ["Go", "PostgreSQL"],
    });
    expect(read.get(ids[3]!)!.post).toBe("Write the docs.");
    expect(await jobIdsByUrl(db, "https://acme.example/careers/3")).toEqual([ids[2]]);

    // Saved jobs, history and the search postings are there on the first request.
    const saved = await listSavedJobs(db, user);
    expect(saved.map((item) => item.closed)).toEqual([false, false]);
    // History moved into its buckets (20261218130010_job_history_packs.sql), and a card still reads it.
    expect(await historyRows(db)).toEqual([
      { dedupe: 1000, listing: ids[0], first: posted - 100, last: posted - 100, posts: 3 },
    ]);
    expect(await historyFor(db, [publicJobId(ids[0]!)], NOW)).toEqual(
      new Map([[publicJobId(ids[0]!), { posts: 3, firstAt: (posted - 100) * 60_000 }]]),
    );
    const found = await searchDocs(db, ["postgresql"], false, { limit: 10, offset: 0 });
    // The copy and the Himalayas job are never searched.
    expect(found.ids.sort()).toEqual([ids[0], ids[2]].sort());

    // The next daily read of the board keeps the ids and writes its parts as the app does.
    await saveJobs(
      db,
      { source: "greenhouse", board: "acme" },
      ["1", "2", "3"].map((ext, i) => ({
        externalId: ext,
        company: "Acme",
        title: i === 2 ? "Backend Engineer (Payments)" : "Backend Engineer",
        location: rows[i]!.location,
        remote: false,
        employmentType: "full_time" as const,
        postedAt: NOW - 2 * DAY,
        validThrough: null,
        url:
          i === 2
            ? "https://acme.example/careers/3"
            : `https://job-boards.greenhouse.io/acme/jobs/${ext}`,
        text: "Go and PostgreSQL.",
      })),
      NOW,
      { snapshot: true },
    );
    const { rows: after } = await client.query<{ id: string; cold: number }>(
      "select id::text, get_byte(p.cold, 0) as cold from public.packed_jobs j join public.job_packs p on p.board = j.board where j.board = $1 order by id",
      [acme],
    );
    expect(after.map((row) => Number(row.id)).sort()).toEqual(ids.slice(0, 3).sort());
    expect(new Set(after.map((row) => row.cold))).toEqual(new Set([1]));
  });
});
