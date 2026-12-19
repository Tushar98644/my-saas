import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { companyVisa } from "@/db/schema";
import { resetDb } from "@/lib/auth/test-helpers";
import { resetBoardData } from "@/lib/board/data";
import { rebuildMatchIndex } from "@/lib/job-feed/match-index";
import type { RawJob } from "@/lib/job-feed/parsers";
import { refreshSkillWeights, saveJobs, syncBoards } from "@/lib/job-feed/store";
import { exportJobFiles } from "@/lib/job-files/export";
import { resetJobFiles } from "@/lib/job-files/read";
import { localSink } from "@/lib/job-files/sink";
import { GET as getMore } from "./[id]/more/route";
import { GET as getJob } from "./[id]/route";
import { GET as getCompany } from "./companies/[slug]/route";
import { GET as getCompanies } from "./companies/route";
import { GET } from "./route";
import { GET as getSalaries } from "./salaries/route";
import { GET as getSuggest } from "./suggest/route";

const DAY = 24 * 60 * 60 * 1_000;
const NOW = Date.now();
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
    text: `${SECRET}. Build services in Go and PostgreSQL. Job ${id}.`,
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
  jobs: { id: string; title: string; company: string; workplace: string; visa: boolean }[];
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
          text: `${SECRET}. Sell SaaS. Salesforce.\nSalary: €70,000 - €90,000 per year`,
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

  it("lists every open job with facets, cacheable, and no link, board or post", async () => {
    const { status, cache, body, text } = await read();
    expect(status).toBe(200);
    expect(cache).toBe("public, max-age=60, s-maxage=900, stale-while-revalidate=3600");
    expect(body.total).toBe(6);
    expect(body.pages).toBe(1);
    expect(body.jobs.map((job) => job.title)).toContain("Product Designer");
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
    const extra = body as unknown as {
      postedByDay: number[];
      cities: { name: string; country: string; lat: number; lon: number; count: number }[];
    };
    expect(extra.postedByDay).toHaveLength(30);
    expect(extra.postedByDay.reduce((a, b) => a + b)).toBe(6);
    expect(extra.cities.map((city) => city.name).sort()).toEqual([
      "Berlin",
      "London",
      "New York City",
    ]);
    for (const city of extra.cities) {
      expect(city.count).toBe(1);
      expect(typeof city.lat).toBe("number");
      expect(typeof city.lon).toBe("number");
    }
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
    const { items } = JSON.parse(text) as { items: { kind: string; value: string; count: number }[] };
    expect(items.length).toBeGreaterThan(1);
    for (const item of items)
      expect((await read(`q=${item.value.toLowerCase().replaceAll(" ", "+")}`)).body.total).toBe(
        item.count,
      );
    expectNoLinks(text);

    const moved = await ask("q=%20BERLIN&field=where&x=1");
    expect(moved.status).toBe(308);
    expect(moved.headers.get("location")).toBe("/api/board/suggest?field=where&q=berlin");
    for (const bad of ["", "field=who", `field=what&q=${"x".repeat(5_000)}`, "field=what&q=a&q=b"]) {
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
    expect(res.headers.get("cache-control")).toContain("s-maxage=900");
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
