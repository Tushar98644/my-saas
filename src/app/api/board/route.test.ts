import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { companyVisa, rateLimits } from "@/db/schema";
import { cookieJar, resetDb, setPlan, signInAs } from "@/features/auth/lib/test-helpers";
import { resetBoardData } from "@/features/board/lib/data";
import { DAILY_JOBS, FREE_DAILY_JOBS } from "@/features/jobs/lib/match/daily-jobs";
import { rebuildMatchIndex } from "@/features/jobs/lib/match/match-index";
import type { RawJob } from "@/features/jobs/lib/read/parsers";
import { refreshSkillWeights, saveJobs, syncBoards } from "@/features/jobs/lib/store/store";
import { exportJobFiles } from "@/features/jobs/lib/files/export";
import { resetJobFiles } from "@/features/jobs/lib/files/read";
import { openingLines } from "@/features/jobs/lib/match/paywall";
import { localSink } from "@/features/jobs/lib/files/sink";
import { GET as getMore } from "./[id]/more/route";
import { GET as getJob } from "./[id]/route";
import { GET as getCompany } from "./companies/[slug]/route";
import { GET as getCompanies } from "./companies/route";
import { GET } from "./route";
import { GET as getSalaries } from "./salaries/route";
import { GET as getSuggest } from "./suggest/route";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);
vi.mock(
  "@/features/auth/lib/supabase/server",
  async () => (await import("@/features/auth/lib/test-helpers")).supabaseServerMock,
);

const DAY = 24 * 60 * 60 * 1_000;
const NOW = Date.now();
// Two lines anyone may read, and what comes after them.
const OPENING = "We make calm software for nurses. ".repeat(6);
const SECRET = "Secret post text the board must never print";

function raw(id: string, overrides: Partial<RawJob> = {}): RawJob {
  return {
    externalId: id,
    company: "Acme",
    title: `Backend Engineer ${id}`,
    location: "Remote - Germany",
    remote: true,
    employmentType: "full_time",
    postedAt: NOW - DAY / 2,
    validThrough: null,
    url: `https://job-boards.greenhouse.io/acme/jobs/${id}`,
    text: `${OPENING}${SECRET}. Build services in Go and PostgreSQL. Job ${id}.`,
    ...overrides,
  };
}

const FORBIDDEN = new Set([
  "url",
  "applyUrl",
  "link",
  "links",
  "ext",
  "externalId",
  "post",
  "posting",
  "text",
  "description",
  "source",
  "board",
  "token",
]);

function keysOf(value: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(value)) value.forEach((item) => keysOf(item, out));
  else if (value && typeof value === "object")
    for (const [key, item] of Object.entries(value)) {
      out.add(key);
      keysOf(item, out);
    }
  return out;
}

function expectNoLinks(text: string) {
  const body = JSON.parse(text) as unknown;
  expect([...keysOf(body)].filter((key) => FORBIDDEN.has(key))).toEqual([]);
  expect(text).not.toContain("greenhouse.io");
  expect(text).not.toContain("lever.co");
  expect(text).not.toContain(SECRET);
}

const ask = (query = "") =>
  GET(new Request(`http://localhost/api/board${query ? `?${query}` : ""}`));

type Body = {
  total: number;
  pages: number;
  updatedAt: string;
  facets: { workplace: Record<string, number>; level: Record<string, number>; visa: number };
  jobs: {
    id: string;
    title: string;
    company: string;
    workplace: string;
    visa: boolean;
    first?: [text: string, cut: boolean];
  }[];
};

async function read(
  query = "",
): Promise<{ status: number; cache: string | null; body: Body; text: string }> {
  const res = await ask(query);
  const text = await res.text();
  return {
    status: res.status,
    cache: res.headers.get("cache-control"),
    body: JSON.parse(text) as Body,
    text,
  };
}

describe("GET /api/board", () => {
  let dir = "";
  beforeAll(async () => {
    await resetDb();
    const db = await getDb();
    await syncBoards(db, [
      { ats: "greenhouse", token: "acme", company: "Acme" },
      { ats: "lever", token: "beta", company: "Beta", startup: true },
    ]);
    await saveJobs(
      db,
      { source: "greenhouse", board: "acme" },
      [
        raw("1"),
        raw("2", { title: "Senior Backend Engineer", location: "Berlin, Germany", remote: false }),
        raw("3", {
          title: "Account Executive",
          text: `${OPENING}${SECRET}. Sell SaaS. Salesforce.\nSalary: €70,000 - €90,000 per year`,
        }),
        raw("4", { title: "Frontend Engineer", location: "Hybrid - London, UK", remote: false }),
        raw("5", { title: "Data Engineer", postedAt: NOW - 20 * DAY }),
      ],
      NOW,
      { snapshot: true },
    );
    await saveJobs(
      db,
      { source: "lever", board: "beta" },
      [
        raw("b1", {
          company: "Beta",
          title: "Product Designer",
          location: "New York, NY",
          remote: false,
          url: "https://jobs.lever.co/beta/b1",
        }),
      ],
      NOW,
      { snapshot: true },
    );
    await db.insert(companyVisa).values({
      companyKey: "beta",
      ukName: null,
      h1bYear: new Date(NOW).getUTCFullYear(),
      h1bApprovals: 10,
      usName: "Beta Inc",
      checkedAt: NOW,
    });
    await refreshSkillWeights(db, NOW);
    await rebuildMatchIndex(db, NOW);
  });

  afterEach(async () => {
    delete process.env.JOBS_FROM_FILES;
    delete process.env.JOB_FILES_DIR;
    resetJobFiles();
    resetBoardData();
    if (dir) await rm(dir, { recursive: true, force: true });
    dir = "";
  });

  it("lists every open job with facets, cacheable, and no link, board or more than a post's first lines", async () => {
    const { status, cache, body, text } = await read();
    expect(status).toBe(200);
    expect(cache).toBe("public, max-age=60, s-maxage=900, stale-while-revalidate=3600");
    expect(body.total).toBe(6);
    expect(body.pages).toBe(1);
    expect(body.jobs.map((job) => job.title)).toContain("Product Designer");
    for (const { first } of body.jobs) expect(first).toEqual([openingLines(OPENING).text, true]);
    expect(body.facets.workplace).toEqual({ remote: 3, hybrid: 1, onsite: 2 });
    expect(body.facets.visa).toBe(1);
    const more = body.facets as unknown as {
      type: Record<string, number>;
      startup: number;
      country: { code: string; n: number }[];
    };
    expect(more.type).toEqual({ full_time: 6 });
    expect(more.startup).toBe(1);
    expect(more.country[0]).toEqual({ code: "DE", n: 4 });
    expect(more.country.map((entry) => entry.code).sort()).toEqual(["DE", "GB", "US"]);
    expect((body as unknown as { topCompanies: unknown }).topCompanies).toEqual([
      { name: "Acme", slug: "acme", logo: null, count: 5 },
      { name: "Beta", slug: "beta", logo: null, count: 1 },
    ]);
    expect((body as unknown as { payByLevel: unknown }).payByLevel).toEqual({});
    // The page's own needs only: nothing it never shows is sent.
    expect(body).not.toHaveProperty("cities");
    expect(body).not.toHaveProperty("postedByDay");
    expect(body.jobs.find((job) => job.company === "Beta")?.visa).toBe(true);
    expectNoLinks(text);
  });

  it("searches words and filters, with each facet ignoring its own filter", async () => {
    const engineers = await read("q=engineer");
    expect(engineers.body.jobs.map((job) => job.title).sort()).toEqual([
      "Backend Engineer 1",
      "Data Engineer",
      "Frontend Engineer",
      "Senior Backend Engineer",
    ]);
    const remote = await read("q=engineer&workplace=remote");
    expect(remote.body.total).toBe(2);
    expect(remote.body.facets.workplace).toEqual({ remote: 2, hybrid: 1, onsite: 1 });
    expect((await read("posted=7d&where=germany")).body.total).toBe(3);
    expect((await read("where=berlin")).body.jobs.map((job) => job.title)).toEqual([
      "Senior Backend Engineer",
    ]);
    expect((await read("visa=1")).body.jobs.map((job) => job.company)).toEqual(["Beta"]);
  });

  it("sends a query in another form to its canonical one, and refuses bad params", async () => {
    const moved = await ask("workplace=remote,hybrid&q=Engineer&utm_source=x");
    expect(moved.status).toBe(308);
    expect(moved.headers.get("location")).toBe("/api/board?q=engineer&workplace=hybrid%2Cremote");
    expect(moved.headers.get("cache-control")).toContain("s-maxage");
    for (const bad of ["posted=week", "level=ceo", "page=501", "region=mars", "sort=old"]) {
      const res = await ask(bad);
      expect(res.status).toBe(400);
    }
  });

  it("opens pages 2 to 120 with an account and the rest with Pro, out of shared caches", async () => {
    const refuses = async (page: number, status: number, code: string) => {
      const res = await ask(`page=${page}`);
      expect(res.status).toBe(status);
      expect(res.headers.get("cache-control")).toContain("no-store");
      expect(await res.json()).toMatchObject({ error: { code } });
    };
    const opens = async (page: number) => {
      const res = await ask(`page=${page}`);
      expect(res.status).toBe(200);
      expect(res.headers.get("cache-control")).toBe("private, max-age=300");
    };
    for (const page of [2, 121]) await refuses(page, 401, "unauthorized");
    const user = await signInAs("ada@example.com");
    for (const page of [2, 120]) await opens(page);
    await refuses(121, 403, "upgrade_required");
    // Free has read its pages for today; Pro goes on, to a search's last one.
    await (await getDb()).update(rateLimits).set({ count: FREE_DAILY_JOBS.pages });
    expect((await ask("page=3")).status).toBe(429);
    await setPlan(user, "pro");
    for (const page of [121, 500]) await opens(page);
    // No account reads its way through the whole list, paid or not.
    await (await getDb()).update(rateLimits).set({ count: DAILY_JOBS.pages });
    expect((await ask("page=3")).status).toBe(429);
    cookieJar.clear();
    expect((await ask("")).headers.get("cache-control")).toContain("s-maxage");
  });

  it("answers the same from the job files as from the database", async () => {
    const fromDb = await read("posted=30d&q=engineer");
    dir = await mkdtemp(path.join(os.tmpdir(), "board-files-"));
    await exportJobFiles(await getDb(), localSink(dir), { now: NOW, run: "board" });
    process.env.JOBS_FROM_FILES = "1";
    process.env.JOB_FILES_DIR = dir;
    resetJobFiles();
    const fromFiles = await read("posted=30d&q=engineer");
    expect(fromFiles.status).toBe(200);
    expect({ ...fromFiles.body, updatedAt: "" }).toEqual({ ...fromDb.body, updatedAt: "" });
    expect(fromFiles.body.total).toBe(4);
    expectNoLinks(fromFiles.text);
    const all = await read();
    expect(all.body.total).toBe(6);
    expectNoLinks(all.text);
    const filtered = "country=US&startup=1&type=full_time";
    const filesNarrow = await read(filtered);
    delete process.env.JOBS_FROM_FILES;
    resetBoardData();
    const dbNarrow = await read(filtered);
    expect(filesNarrow.body.jobs.map((job) => job.title)).toEqual(["Product Designer"]);
    expect({ ...filesNarrow.body, updatedAt: "" }).toEqual({ ...dbNarrow.body, updatedAt: "" });
  });

  it("opens one job for anyone, without its link or post", async () => {
    const { body } = await read();
    const listed = body.jobs[0]!;
    const res = await getJob(new Request(`http://localhost/api/board/${listed.id}`), {
      params: Promise.resolve({ id: listed.id }),
    });
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("s-maxage=3600");
    const text = await res.text();
    expect((JSON.parse(text) as { job: unknown }).job).toEqual(listed);
    expectNoLinks(text);
    const missing = await getJob(new Request("http://localhost/api/board/nope"), {
      params: Promise.resolve({ id: "nope" }),
    });
    expect(missing.status).toBe(404);
  });

  it("opens the companies list's later pages by the same rule", async () => {
    const get = (page: number) =>
      getCompanies(new Request(`http://localhost/api/board/companies?page=${page}`));
    for (const page of [2, 121]) expect((await get(page)).status).toBe(401);
    const user = await signInAs("lin@example.com");
    const second = await get(2);
    expect(second.status).toBe(200);
    expect(second.headers.get("cache-control")).toBe("private, max-age=300");
    expect((await get(121)).status).toBe(403);
    await setPlan(user, "pro");
    expect((await get(121)).status).toBe(200);
  });

  it("gives every role and country on the Salaries page to an account only", async () => {
    const get = (params: string) =>
      getSalaries(new Request(`http://localhost/api/board/salaries${params}`));
    // The test before signed in.
    cookieJar.clear();
    expect((await get("?full=1&me=1")).status).toBe(401);
    const refused = await get("?full=1");
    expect(refused.status).toBe(401);
    expect(refused.headers.get("cache-control")).toContain("no-store");
    await signInAs("mae@example.com");
    const full = await get("?full=1");
    expect(full.status).toBe(200);
    expect(full.headers.get("cache-control")).toBe("private, max-age=300");
    // With who is looking beside it, for a page that knows neither yet.
    const both = await get("?full=1&me=1");
    expect(both.headers.get("cache-control")).toContain("no-store");
    const { pay, me } = (await both.json()) as { pay: object; me: { user: { email: string } } };
    expect(pay).toEqual({ ...((await full.json()) as object), ok: undefined });
    expect(me.user.email).toBe("mae@example.com");
    // The plain answer is the shared one, whoever asks.
    expect((await get("")).headers.get("cache-control")).toContain("s-maxage");
  });

  it("lists companies and opens one, cacheable, with its jobs on the board", async () => {
    const res = await getCompanies(new Request("http://localhost/api/board/companies"));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe(
      "public, max-age=60, s-maxage=900, stale-while-revalidate=3600",
    );
    const text = await res.text();
    const list = JSON.parse(text) as {
      total: number;
      pages: number;
      companies: { slug: string; name: string; jobs: number; levels: unknown }[];
    };
    expect(list.total).toBe(2);
    expect(list.companies.map((c) => [c.slug, c.name, c.jobs])).toEqual([
      ["acme", "Acme", 5],
      ["beta", "Beta", 1],
    ]);
    expectNoLinks(text);
    const moved = await getCompanies(
      new Request("http://localhost/api/board/companies?sort=jobs&q=Ac&utm=1"),
    );
    expect(moved.status).toBe(308);
    expect(moved.headers.get("location")).toBe("/api/board/companies?q=ac");
    expect(
      (await getCompanies(new Request("http://localhost/api/board/companies?sort=best"))).status,
    ).toBe(400);

    const open = (slug: string) =>
      getCompany(new Request(`http://localhost/api/board/companies/${slug}`), {
        params: Promise.resolve({ slug }),
      });
    const acme = await open("acme");
    expect(acme.status).toBe(200);
    expect(acme.headers.get("cache-control")).toContain("s-maxage=900");
    const detailText = await acme.text();
    const detail = JSON.parse(detailText) as {
      jobs: number;
      postedByDay: number[];
      workplaces: Record<string, number>;
      places: { name: string; country: string; count: number }[];
      placesAre: "cities" | "countries";
    };
    expect(detail.jobs).toBe(5);
    expect(detail.postedByDay).toHaveLength(30);
    expect(detail.workplaces).toEqual({ remote: 3, hybrid: 1, onsite: 1 });
    // Most of its jobs name no city: "Where they hire" lists countries, never cities and countries mixed.
    expect(detail.placesAre).toBe("countries");
    expect(detail.places.map((place) => place.name)).toEqual(["Germany", "United Kingdom"]);
    expectNoLinks(detailText);
    expect((await open("ACME")).status).toBe(308);
    expect((await open("nope")).status).toBe(404);
    expect((await open("bad_slug")).status).toBe(404);

    const jobs = await read("company=beta");
    expect(jobs.body.jobs.map((job) => job.title)).toEqual(["Product Designer"]);
    expect(jobs.body.total).toBe(1);
  });

  it("suggests searches with their own counts, cacheable and with no link or source", async () => {
    const ask = (query: string) =>
      getSuggest(new Request(`http://localhost/api/board/suggest?${query}`));
    const res = await ask("field=what&q=engineer");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("s-maxage=900");
    const text = await res.text();
    const { items } = JSON.parse(text) as {
      items: { kind: string; value: string; count: number }[];
    };
    expect(items.length).toBeGreaterThan(1);
    for (const item of items)
      expect((await read(`q=${item.value.toLowerCase().replaceAll(" ", "+")}`)).body.total).toBe(
        item.count,
      );
    expectNoLinks(text);

    const moved = await ask("q=%20BERLIN&field=where&x=1");
    expect(moved.status).toBe(308);
    expect(moved.headers.get("location")).toBe("/api/board/suggest?field=where&q=berlin");
    for (const bad of [
      "",
      "field=who",
      `field=what&q=${"x".repeat(5_000)}`,
      "field=what&q=a&q=b",
    ]) {
      const refused = await ask(bad);
      expect(refused.status).toBe(400);
      expect(refused.headers.get("cache-control")).toContain("s-maxage=3600");
    }
    expect(await (await ask("field=what&q=%25_%27%3C")).json()).toMatchObject({ items: [] });
  });

  it("gives jobs like one and its company's others, never itself, a link or a post", async () => {
    const more = (id: string) =>
      getMore(new Request(`http://localhost/api/board/${id}/more`), {
        params: Promise.resolve({ id }),
      });
    const jobs = (await read()).body.jobs;
    const acme = jobs.find((job) => job.company === "Acme")!;
    const res = await more(acme.id);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("s-maxage=3600");
    const text = await res.text();
    const body = JSON.parse(text) as { similar: Body["jobs"]; company: Body["jobs"] };
    expect(body.company).toHaveLength(4);
    expect(body.company.every((job) => job.company === "Acme" && job.id !== acme.id)).toBe(true);
    expect(body.similar.every((job) => job.company !== "Acme")).toBe(true);
    expectNoLinks(text);
    for (const bad of ["nope", "x".repeat(5_000), "00000000-0000-4000-8000-000000000bb8"])
      expect((await more(bad)).status).toBe(404);
  });

  it("shows posted pay and sums up salaries from the job files, without links or posts", async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), "board-files-"));
    await exportJobFiles(await getDb(), localSink(dir), { now: NOW, run: "salaries" });
    process.env.JOBS_FROM_FILES = "1";
    process.env.JOB_FILES_DIR = dir;
    resetJobFiles();
    const paid = await read("pay=1");
    expect(paid.body.total).toBe(1);
    expect((paid.body.jobs[0] as unknown as { pay: unknown }).pay).toEqual({
      min: 70_000,
      max: 90_000,
      currency: "EUR",
      period: "year",
    });
    expect((paid.body.facets as unknown as { pay: number }).pay).toBe(1);
    const sorted = await read("sort=pay");
    expect(sorted.body.jobs[0]!.title).toBe("Account Executive");

    const res = await getSalaries(new Request("http://localhost/api/board/salaries"));
    expect(res.status).toBe(200);
    // Made just now, so kept until the next day's run.
    const kept = /s-maxage=(\d+)/.exec(res.headers.get("cache-control") ?? "")?.[1];
    expect(Number(kept)).toBeGreaterThan(86_000);
    const text = await res.text();
    expect(JSON.parse(text)).toMatchObject({
      n: 1,
      currency: "EUR",
      median: null,
      currencies: [{ currency: "EUR", n: 1 }],
      byLevel: {},
      byCountry: [],
      roles: [],
      histogram: [],
    });
    expectNoLinks(text);
    const moved = await getSalaries(
      new Request("http://localhost/api/board/salaries?currency=eur&q=Sales&x=1"),
    );
    expect(moved.status).toBe(308);
    expect(moved.headers.get("location")).toBe("/api/board/salaries?currency=EUR&q=sales");
    const bad = await getSalaries(new Request("http://localhost/api/board/salaries?level=ceo"));
    expect(bad.status).toBe(400);
  });
});
