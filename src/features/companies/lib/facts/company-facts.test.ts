import { mkdtemp, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { jsonFile } from "@/features/jobs/lib/files/format";
import { JobReadError } from "@/features/jobs/lib/posting/errors";
import { fakeNet } from "@/features/jobs/lib/posting/test-network";
import { companyDomain, domainFits, nameHints, registrable } from "./domain";
import { PoliteFetcher } from "./fetch";
import { metaContent, parseHtml, titleOf } from "./html";
import { hiringLogos, hiringPage, linksToHiring, statedDomain } from "./hiring-page";
import { BOARD_RATIO, iconUrls, jobPageLogo, logoPicture } from "./logo";
import { founderRole, personName, profileUrl, sameName } from "./names";
import { dueCompanies, refreshCompanies, type Company } from "./refresh";
import { aboutPages, foundersOn, isCompanySite, siteFacts } from "./site";
import {
  companyAbouts,
  factKeys,
  founderCounts,
  keptFounders,
  localStore,
  parseRemovals,
  publishFacts,
  readState,
  REMOVALS_KEY,
  writeState,
} from "./store";
import type { FactsRecord } from "./types";
import {
  commonsPicture,
  matchItems,
  readFacts,
  sitesOf,
  WIKIDATA_ENDPOINT,
  type SparqlReply,
} from "./wikidata";

vi.mock("node:dns", async (importOriginal) =>
  (await import("@/features/jobs/lib/posting/test-network")).dnsMock(
    await importOriginal<typeof import("node:dns")>(),
  ),
);
vi.mock(
  "@/features/jobs/lib/posting/transport",
  async () => (await import("@/features/jobs/lib/posting/test-network")).transportMock,
);

const NOW = Date.UTC(2026, 11, 19);
const PUBLIC_IP = "93.184.215.14";
const uri = (id: string) => `http://www.wikidata.org/entity/${id}`;
const reply = (rows: Record<string, string>[]): SparqlReply => ({
  results: {
    bindings: rows.map((row) =>
      Object.fromEntries(Object.entries(row).map(([k, value]) => [k, { value }])),
    ),
  },
});

const HOME = `<html><head><title>Acme | Rockets for everyone</title></head><body>
  <a href="/about">About</a><a href="/team/">Team</a><a href="/blog/about-us">Post</a><a href="https://other.com/team">Other</a>
  <div class="testimonial"><h3>Tom Other</h3><p>Founder</p></div></body></html>`;
const TEAM = `<html><head><title>Team | Acme</title></head><body><h2>Meet the team</h2>
  <div class="grid">
    <div class="card"><img src="a.jpg"><h3>Ada Lovelace</h3><p>Co-Founder &amp; CEO</p><a href="https://www.linkedin.com/in/ada-l/?x=1">in</a><a href="mailto:ada@acme.com">mail</a></div>
    <div class="card"><h3>Grace Hopper</h3><p>CO-FOUNDER</p></div>
    <div class="card"><h3>Alan Turing</h3><p>Founding Engineer</p></div>
  </div>
  <h2>Our investors</h2><div class="card"><h3>Ivan Vestor</h3><p>Founder</p></div>
  <h2>Friends</h2><div class="card"><h3>Pat Else</h3><p>Founder, Other Inc</p></div></body></html>`;

describe("names", () => {
  it("compares company names without their legal form, and nothing looser", () => {
    expect(sameName("Acme GmbH", "ACME")).toBe(true);
    expect(sameName("Acme", "Acme Foundation")).toBe(false);
    expect(sameName("", "")).toBe(false);
  });
  it("takes people, not headings or places", () => {
    for (const name of ["Ada Lovelace", "J. R. Smith", "Ludwig van der Berg", "Zoë O'Neil-Brown"])
      expect(personName(name)).toBe(name);
    for (const text of [
      "Our Team",
      "Read More",
      "San Francisco",
      "New York City",
      "Ada",
      "Series A",
      "ada lovelace",
    ])
      expect(personName(text)).toBeNull();
  });
  it("takes a founder's role only when it is all the text says", () => {
    expect(founderRole("CO-FOUNDER & CEO", "Acme")).toBe("Co-founder and CEO");
    expect(founderRole("Founder, Acme Inc", "Acme")).toBe("Founder");
    for (const text of [
      "Founding Engineer",
      "Founder, Other Inc",
      "Founder of Other",
      "Former co-founder",
      "Founder's office",
    ])
      expect(founderRole(text, "Acme")).toBeNull();
  });
  it("keeps a person's profile link in one form, and no other link", () => {
    expect(profileUrl("https://uk.linkedin.com/in/ada-l/?trk=x")).toBe(
      "https://www.linkedin.com/in/ada-l",
    );
    expect(profileUrl("https://twitter.com/ada")).toBe("https://x.com/ada");
    for (const url of [
      "https://www.linkedin.com/company/acme",
      "mailto:ada@acme.com",
      "https://evil.com/in/ada",
      "javascript:alert(1)",
    ])
      expect(profileUrl(url)).toBeNull();
  });
});

describe("the company's domain", () => {
  it("comes from its own posts and must read like its name", () => {
    expect(registrable("careers.acme.co.uk")).toBe("acme.co.uk");
    expect(registrable("jobs.ashbyhq.com")).toBeNull();
    expect(domainFits("acme.io", ["Acme GmbH"])).toBe(2);
    expect(domainFits("datadoghq.com", ["Datadog"])).toBe(1);
    expect(domainFits("acmepartners.com", ["Acme"])).toBe(0);
    expect(
      companyDomain(
        ["See https://bigcustomer.com and https://careers.acme.com/x, ask jobs@acme.com"],
        ["Acme"],
      ),
    ).toEqual({
      domain: "acme.com",
      fit: 2,
    });
    expect(companyDomain(["See https://bigcustomer.com"], ["Acme"])).toBeNull();
    expect(nameHints("FLZR GmbH", "1sp-agency")).toEqual(["FLZR GmbH"]);
    expect(nameHints("3MG Roofing & Solar", "3mgroofing")).toEqual([
      "3MG Roofing & Solar",
      "3mgroofing",
    ]);
    expect(domainFits("3mg.com", ["3MG Roofing & Solar"])).toBe(1);
  });
});

describe("a logo with an empty margin", () => {
  const drawn = (svg: string) => sharp(Buffer.from(svg)).png().toBuffer();
  const inked = async (picture: Buffer | null) => {
    const { data, info } = await sharp(picture!).raw().toBuffer({ resolveWithObject: true });
    let [left, right] = [info.width, 0];
    for (let i = 0; i < data.length; i += info.channels)
      if (data[i]! < 128) {
        const x = (i / info.channels) % info.width;
        [left, right] = [Math.min(left, x), Math.max(right, x)];
      }
    return right - left + 1;
  };
  const box = (inside: string, ground = "") =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400">${ground}${inside}</svg>`;
  it("fills the tile with a name drawn small on white, and keeps an app icon's colour", async () => {
    const white = `<rect width="400" height="400" fill="#fff"/>`;
    const small = await drawn(
      box(`<rect x="130" y="180" width="140" height="40" fill="#111"/>`, white),
    );
    expect(await logoPicture(small)).toBeNull();
    expect(await inked(await logoPicture(small, BOARD_RATIO))).toBeGreaterThan(100);
    const app = await drawn(
      box(
        `<rect x="180" y="180" width="40" height="40" fill="#fff"/>`,
        `<rect width="400" height="400" fill="#113"/>`,
      ),
    );
    expect(await inked(await logoPicture(app))).toBe(112);
  });
  it("never takes white letters on a clear ground for margin", async () => {
    const mixed = await drawn(
      box(
        `<rect x="20" y="150" width="250" height="100" fill="#fff"/><rect x="300" y="150" width="80" height="100" fill="#111"/>`,
      ),
    );
    expect(await inked(await logoPicture(mixed, BOARD_RATIO))).toBeLessThan(40);
  });
});

describe("Wikidata", () => {
  const wanted = [{ slug: "acme", names: ["Acme"], domain: "acme.com" }];
  const item = (id: string, site: string, name: string, more: Record<string, string>[] = []) => [
    { item: uri(id), site, k: "name", v: name },
    ...more.map((row) => ({ item: uri(id), site, ...row })),
  ];
  it("matches on the website's domain and the name together, and only one item", () => {
    const match = (rows: Record<string, string>[]) => matchItems(wanted, reply(rows)).get("acme");
    expect(match(item("Q1", "https://www.acme.com/", "Acme, Inc."))).toBe("Q1");
    expect(match(item("Q1", "https://acme.org/", "Acme"))).toBeUndefined();
    expect(match(item("Q1", "https://acme.com/", "Acme Foundation"))).toBeUndefined();
    expect(
      match(item("Q1", "https://acme.com/", "Acme", [{ k: "ended", v: "2019-01-01T00:00:00Z" }])),
    ).toBeUndefined();
    expect(
      match([
        ...item("Q1", "https://acme.com/", "Acme"),
        ...item("Q2", "https://acme.com", "Acme"),
      ]),
    ).toBeUndefined();
  });
  it("asks for the domain's own addresses only", () => {
    expect(sitesOf({ domain: "acme.com", home: "about.acme.com" })).toContain(
      "https://about.acme.com/",
    );
    expect(sitesOf({ domain: "acme.com", home: "evil.com" }).join()).not.toContain("evil");
  });
  it("reads facts, and leaves out what is unsure", () => {
    const row = (k: string, v: string, more = {}) => ({ item: uri("Q1"), k, v, ...more });
    const facts = readFacts(
      reply([
        row("summary", "rocket maker"),
        row("founded", "2012-01-01T00:00:00Z", { x: "9" }),
        row("hq", "Berlin", { x: "Germany" }),
        row("founder", "Ada Lovelace", { x: "ada-l", z: uri("Q7") }),
      ]),
    ).get("Q1");
    expect(facts).toEqual({
      about: { summary: "Rocket maker", founded: 2012, hq: "Berlin, Germany" },
      founders: [
        { name: "Ada Lovelace", role: "Founder", profile: "https://www.linkedin.com/in/ada-l" },
      ],
    });
    const dc = readFacts(reply([row("hq", "Washington, D.C.", { x: "United States" })])).get("Q1");
    expect(dc?.about.hq).toBe("Washington, D.C., United States");
    const unsure = readFacts(
      reply([
        row("summary", "company"),
        row("founded", "1900-01-01T00:00:00Z", { x: "7" }),
        row("hq", "Berlin", { x: "Germany" }),
        row("hq", "Paris", { x: "France" }),
      ]),
    ).get("Q1");
    expect(unsure).toEqual({ about: {}, founders: [] });
  });
});

describe("a broken page", () => {
  const texts = (html: string) => parseHtml(html).texts.map((node) => node.text);

  it("keeps the text around a comment, a drawing or a tag that never closes", () => {
    expect(texts("<p>One</p><!-- gone --><svg><text>no</text></svg><p>Two</p>")).toEqual([
      "One",
      "Two",
    ]);
    expect(texts("<p>One</p><svg><g><p>Two</p>")).toEqual(["One", "Two"]);
    expect(texts("<p>One</p><!-- open <p>Two</p>")).toEqual(["One", "!-- open", "Two"]);
    expect(texts("<p>One</b></p><p>1 < 2</p><a <p>Two</p>")).toEqual(["One", "1", "2", "a", "Two"]);
  });

  it.each([
    ["comments", "<!-- a "],
    ["drawings", "<svg a><path d='M0'/>"],
    ["tags", "<div><span>x</b>"],
    ["icon links", "<link "],
    ["meta tags", "<meta a "],
    ["titles", "<title>"],
    ["founders", "<div><p><i>Founder</i>"],
  ])("is read as fast as a good one: %s never closed", (_, piece) => {
    const html = piece.repeat(Math.ceil(1_000_000 / piece.length));
    const started = performance.now();
    const doc = parseHtml(html);
    iconUrls(html, new URL("https://acme.com"));
    metaContent(doc, "og:title");
    titleOf(doc);
    foundersOn(doc, "Acme");
    expect(performance.now() - started).toBeLessThan(4_000);
  });
});

describe("the company's own pages", () => {
  it("names only the people whose own card says founder", () => {
    expect(foundersOn(parseHtml(TEAM), "Acme")).toEqual([
      {
        name: "Ada Lovelace",
        role: "Co-founder and CEO",
        profile: "https://www.linkedin.com/in/ada-l",
      },
      { name: "Grace Hopper", role: "Co-founder" },
    ]);
  });
  it("gives nobody when a card is ambiguous, or the page lists a portfolio", () => {
    const flat = "<div><p>Ada Lovelace</p><p>Founder</p><p>Grace Hopper</p><p>Founder</p></div>";
    expect(foundersOn(parseHtml(flat), "Acme")).toEqual([]);
    const many = ["Ann", "Ben", "Cat", "Dan", "Eve", "Fay", "Gus"]
      .map((first) => `<li><b>${first} Example</b><i>Founder</i></li>`)
      .join("");
    expect(foundersOn(parseHtml(`<ul>${many}</ul>`), "Acme")).toEqual([]);
  });
  it("checks whose site it is and finds its team pages", () => {
    const home = parseHtml(HOME);
    expect(isCompanySite(home, "Acme GmbH")).toBe(true);
    expect(isCompanySite(home, "Apex")).toBe(false);
    expect(aboutPages(home, new URL("https://acme.com/")).map((url) => url.href)).toEqual([
      "https://acme.com/team/",
      "https://acme.com/about",
    ]);
  });
  it("reads the year and place from statements about the company itself", () => {
    const read = (html: string) => {
      const facts = siteFacts(
        [
          { url: "home", doc: parseHtml("") },
          { url: "about", doc: parseHtml(html) },
        ],
        "Acme",
        NOW,
      );
      for (const fact of Object.values(facts)) expect(fact.url).toBe("about");
      return Object.fromEntries(Object.entries(facts).map(([key, fact]) => [key, fact.value]));
    };
    expect(
      read("<p>Acme was founded in 2012. We are headquartered in Berlin, Germany.</p>"),
    ).toEqual({
      founded: 2012,
      hq: "Berlin, Germany",
    });
    expect(
      read(
        "<p>Our customer Apex was founded in 1999.</p><p>We were founded in 2012. Acme was founded in 2013.</p>",
      ),
    ).toEqual({});
    const ld = {
      "@type": "Organization",
      name: "Acme",
      foundingDate: "2011-05-01",
      founder: { "@type": "Person", name: "Ada Lovelace" },
    };
    const html = `<script type="application/ld+json">${JSON.stringify(ld)}</script>`;
    expect(read(html)).toEqual({ founded: 2011 });
    expect(foundersOn(parseHtml(html), "Acme")).toEqual([
      { name: "Ada Lovelace", role: "Founder" },
    ]);
    expect(foundersOn(parseHtml(html), "Apex")).toEqual([]);
  });
});

describe("the polite fetcher", () => {
  const robots = (host: string, body: string, status = 200) =>
    fakeNet.route(`https://${host}/robots.txt`, {
      status,
      headers: { "content-type": "text/plain" },
      body,
    });
  beforeEach(() => {
    fakeNet.reset();
    fakeNet.resolve("acme.com", PUBLIC_IP);
    fakeNet.html("https://acme.com/", HOME);
    fakeNet.html("https://acme.com/team", TEAM);
  });
  const read = (url: string) => new PoliteFetcher(0).page(url);
  const refused = (url: string) =>
    read(url).then(
      () => "read",
      (error: JobReadError) => `${error.reason}:${error.detail ?? ""}`,
    );

  it("reads what robots.txt allows, says who it is, and nothing about us", async () => {
    robots("acme.com", "User-agent: *\nDisallow: /team");
    expect((await read("https://acme.com/")).body).toContain("Rockets");
    expect(fakeNet.requests.map((r) => r.headers["user-agent"])).toEqual([
      "CompanyFactsBot/1.0",
      "CompanyFactsBot/1.0",
    ]);
    expect(await refused("https://acme.com/team")).toBe("blocked:robots");
    expect(fakeNet.urls()).not.toContain("https://acme.com/team");
  });
  it("reads nothing when robots.txt is refused or broken, and everything when there is none", async () => {
    for (const status of [401, 403, 429, 500, 503]) {
      robots("acme.com", "", status);
      expect(await refused("https://acme.com/")).toBe("blocked:robots_unread");
    }
    robots("acme.com", "", 404);
    expect(await refused("https://acme.com/")).toBe("read");
  });
  it("takes a 403 from Amazon's file store as no robots.txt, and from nobody else", async () => {
    for (const host of ["s3.amazonaws.com", "logos.s3.us-west-2.amazonaws.com"]) {
      fakeNet.resolve(host, PUBLIC_IP);
      robots(host, "", 403);
      fakeNet.route(`https://${host}/logo`, { headers: { "content-type": "text/html" }, body: "" });
      expect(await refused(`https://${host}/logo`)).toBe("read");
    }
    fakeNet.resolve("s3.amazonaws.com.acme.com", PUBLIC_IP);
    robots("s3.amazonaws.com.acme.com", "", 403);
    expect(await refused("https://s3.amazonaws.com.acme.com/")).toBe("blocked:robots_unread");
  });
  it("asks the other host's robots.txt before following a redirect", async () => {
    fakeNet.resolve("www.acme.com", PUBLIC_IP);
    fakeNet.redirect("https://acme.com/", "https://www.acme.com/");
    fakeNet.html("https://www.acme.com/", HOME);
    robots("www.acme.com", "User-agent: *\nDisallow: /");
    expect(await refused("https://acme.com/")).toBe("blocked:robots");
    expect(fakeNet.urls()).not.toContain("https://www.acme.com/");
  });
  it("never reaches a private address, by name, by number or after a redirect", async () => {
    fakeNet.resolve("inside.com", PUBLIC_IP, "10.0.0.5");
    expect(await refused("https://inside.com/")).toBe("blocked:robots_unread");
    expect(await refused("http://169.254.169.254/latest")).toBe("private_address:");
    expect(await refused("http://localhost/")).toBe("private_address:");
    fakeNet.redirect("https://acme.com/", "http://127.0.0.1/admin");
    expect(await refused("https://acme.com/")).toBe("private_address:");
    fakeNet.redirect("https://acme.com/", "https://inside.com/");
    expect(await refused("https://acme.com/")).toBe("blocked:robots_unread");
    expect(fakeNet.urls().every((url) => url.startsWith("https://acme.com/"))).toBe(true);
  });
  it("stops at 2 MB and waits its turn per host", async () => {
    fakeNet.route("https://acme.com/big", {
      headers: { "content-type": "text/html" },
      body: [new Uint8Array(1.5 * 1024 ** 2), new Uint8Array(1024 ** 2)],
    });
    expect(await refused("https://acme.com/big")).toBe("too_large:");
    const started = Date.now();
    const fetcher = new PoliteFetcher(60);
    await Promise.all([fetcher.page("https://acme.com/"), fetcher.page("https://acme.com/team")]);
    expect(Date.now() - started).toBeGreaterThanOrEqual(115);
  });
});

describe("removals", () => {
  const founders = [
    { name: "Ada Lovelace", role: "Founder" },
    { name: "Grace Hopper", role: "Founder" },
  ];
  it("leaves out a person here or everywhere, and whole companies", () => {
    const list = (value: unknown) => parseRemovals(Buffer.from(JSON.stringify(value)));
    const one = list({ companies: ["gone"], people: [{ name: "ADA LOVELACE", slug: "acme" }] });
    expect(keptFounders(one, "acme", founders).map((f) => f.name)).toEqual(["Grace Hopper"]);
    expect(keptFounders(one, "beta", founders)).toHaveLength(2);
    expect(keptFounders(one, "gone", founders)).toEqual([]);
    expect(
      keptFounders(list({ companies: [], people: [{ name: "Ada Lovelace" }] }), "beta", founders),
    ).toHaveLength(1);
    expect(parseRemovals(null)).toEqual({ companies: [], people: [] });
    for (const bad of [
      null,
      {},
      { companies: [], people: ["Ada"] },
      { companies: [], people: [{ name: " " }] },
    ])
      expect(() => list(bad)).toThrow();
    expect(() => parseRemovals(Buffer.from("{"))).toThrow();
  });
});

describe("what the finished pages say of a company", () => {
  it("is its public facts and how many founders we know, without who asked to be left out", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "company-facts-"));
    try {
      const store = localStore(dir);
      const known = (...names: string[]): FactsRecord => ({
        at: 1,
        about: { founded: 2_000 + names.length },
        founders: names.map((name) => ({ name, role: "Founder" })),
        sources: {},
      });
      expect(await founderCounts(store)).toEqual(new Map());
      await publishFacts(
        store,
        new Map([
          ["acme", known("Ada Lovelace", "Grace Hopper")],
          ["beta", known("Ada Lovelace")],
          ["gamma", known()],
        ]),
      );
      const list = { companies: ["gamma"], people: [{ name: "Ada Lovelace" }] };
      await store.put("private", REMOVALS_KEY, Buffer.from(JSON.stringify(list)));
      expect(await founderCounts(store)).toEqual(new Map([["acme", 1]]));
      expect([...(await companyAbouts(store))].sort()).toEqual([
        ["acme", { founded: 2002 }],
        ["beta", { founded: 2001 }],
      ]);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

describe("the run's own state", () => {
  it("is kept in 4 files, and read from the 64 older ones until all 4 are there", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "company-facts-"));
    try {
      const store = localStore(dir);
      const record = (at: number): FactsRecord => ({ at, about: {}, founders: [], sources: {} });
      const slugs = Array.from({ length: 40 }, (_, at) => `company-${at}`).sort();
      await store.put("private", factKeys.oldState(63), jsonFile({ acme: record(1) }));
      expect(await readState(store)).toEqual(new Map([["acme", record(1)]]));
      await writeState(store, new Map(slugs.map((slug) => [slug, record(2)])));
      const files = await readdir(path.join(dir, "private/state/company-facts"));
      expect(files.sort()).toEqual(["63.br", ...[0, 1, 2, 3].map((part) => `part-${part}.br`)]);
      expect([...(await readState(store)).keys()].sort()).toEqual(slugs);
      await rm(path.join(dir, "private", factKeys.state(2)));
      expect([...(await readState(store)).keys()]).toEqual(["acme"]);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

describe("the refresh", () => {
  let dir = "";
  beforeEach(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), "company-facts-"));
    fakeNet.reset();
    fakeNet.resolve("acme.com", PUBLIC_IP);
    fakeNet.resolve("qlever.dev", PUBLIC_IP);
    fakeNet.html("https://acme.com/", HOME);
    fakeNet.html("https://acme.com/team/", TEAM);
    fakeNet.route(WIKIDATA_ENDPOINT, ({ body }) => ({
      headers: { "content-type": "application/sparql-results+json" },
      body: JSON.stringify(
        body!.includes("P856")
          ? reply([{ item: uri("Q1"), site: "https://acme.com/", k: "name", v: "Acme" }])
          : reply([
              { item: uri("Q1"), k: "summary", v: "rocket maker" },
              { item: uri("Q1"), k: "founder", v: "Ada Lovelace" },
            ]),
      ),
    }));
  });
  afterEach(() => rm(dir, { recursive: true, force: true }));
  const companies: Company[] = [
    { slug: "acme", name: "Acme", jobs: 5 },
    { slug: "beta", name: "Beta", jobs: 9 },
  ];
  const run = (more: Partial<Parameters<typeof refreshCompanies>[0]> = {}) => {
    const state = more.state ?? new Map<string, FactsRecord>();
    return refreshCompanies({
      companies,
      state,
      removals: { companies: [], people: [] },
      store: localStore(dir),
      fetcher: new PoliteFetcher(0),
      limit: 10,
      now: () => NOW,
      postingOf: async ({ slug }) => ({
        page: null,
        token: "",
        texts: slug === "acme" ? ["Apply at https://acme.com/jobs"] : [],
      }),
      ...more,
    }).then(() => state);
  };

  it("joins the site and Wikidata, with sources kept in the private state only", async () => {
    await run();
    const state = await readState(localStore(dir));
    expect(state.get("acme")).toMatchObject({
      at: NOW,
      domain: "acme.com",
      about: { summary: "Rocket maker", website: "https://acme.com" },
      founders: [
        {
          name: "Ada Lovelace",
          role: "Co-founder and CEO",
          profile: "https://www.linkedin.com/in/ada-l",
        },
        { name: "Grace Hopper", role: "Co-founder" },
      ],
      sources: { summary: "Q1", "founder:Ada Lovelace": "https://acme.com/team/" },
    });
    expect(state.get("beta")).toEqual({ at: NOW, about: {}, founders: [], sources: {} });
    expect(JSON.stringify([...state])).not.toContain("mailto");
  });
  it("takes a square logo from the company's own hiring page, and the website it gives there", async () => {
    const png = await sharp(
      Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#c00"/><circle cx="40" cy="40" r="20" fill="#fff"/></svg>`,
      ),
    )
      .png()
      .toBuffer();
    fakeNet.resolve("jobs.ashbyhq.com", PUBLIC_IP);
    fakeNet.resolve("app.ashbyhq.com", PUBLIC_IP);
    fakeNet.html(
      "https://jobs.ashbyhq.com/acme",
      `<script>{"publicWebsite":"https://acme.com/","logoSquareImageUrl":"https://app.ashbyhq.com/a.png"}</script>`,
    );
    fakeNet.route("https://app.ashbyhq.com/a.png", {
      headers: { "content-type": "image/png" },
      body: [png],
    });
    const state = await run({
      postingOf: async ({ slug }) => ({
        page: null,
        token: "acme",
        texts: [],
        ...(slug === "acme" ? { hiring: { source: "ashby", token: "acme" } } : {}),
      }),
    });
    expect(state.get("acme")).toMatchObject({ domain: "acme.com", logo: expect.any(String) });
    expect(state.get("beta")?.logo).toBeUndefined();
  });
  it("tries the name's own address, and keeps it only when that site links to the hiring page", async () => {
    const tried = (link: string) => {
      fakeNet.html(
        "https://acme.com/",
        HOME.replace("</body>", `<a href="${link}">Jobs</a></body>`),
      );
      return run({
        state: new Map(),
        companies: [companies[0]!],
        postingOf: async () => ({
          page: null,
          token: "acme-2",
          texts: [],
          hiring: { source: "workable", token: "acme-2" },
        }),
      });
    };
    expect((await tried("https://apply.workable.com/acme-2/")).get("acme")?.domain).toBe(
      "acme.com",
    );
    expect(
      (await tried("https://apply.workable.com/acme-20/")).get("acme")?.domain,
    ).toBeUndefined();
  });
  it("takes a logo from Wikimedia for a company whose site can't be read, only when Wikidata has its name and website", async () => {
    const picture = commonsPicture(
      "http://commons.wikimedia.org/wiki/Special:FilePath/Beta%20logo.svg",
    )!;
    expect(picture).toMatch(
      /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/[0-9a-f]\/[0-9a-f]{2}\/Beta_logo\.svg$/,
    );
    fakeNet.resolve("upload.wikimedia.org", PUBLIC_IP);
    fakeNet.route(picture, {
      headers: { "content-type": "image/svg+xml" },
      body: `<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90"><rect width="90" height="90" fill="#06c"/><circle cx="45" cy="45" r="20" fill="#fff"/></svg>`,
    });
    const answer = (name: string) =>
      fakeNet.route(WIKIDATA_ENDPOINT, ({ body }) => ({
        headers: { "content-type": "application/sparql-results+json" },
        body: JSON.stringify(
          body!.includes("P856")
            ? reply([{ item: uri("Q2"), site: "https://www.beta.com/", k: "name", v: name }])
            : reply([
                {
                  item: uri("Q2"),
                  k: "logo",
                  v: "http://commons.wikimedia.org/wiki/Special:FilePath/Beta%20logo.svg",
                },
              ]),
        ),
      }));
    answer("Beta");
    expect((await run({ state: new Map() })).get("beta")).toMatchObject({
      domain: "beta.com",
      logo: expect.any(String),
      sources: { website: "Q2" },
    });
    answer("Beta Foods");
    const other = (await run({ state: new Map() })).get("beta");
    expect(other?.logo).toBeUndefined();
    expect(other?.domain).toBeUndefined();
  });
  it("looks a big employer with no page of its own up by its exact name and country, for its logo alone", async () => {
    const name = "REGION BETA";
    const file = "http://commons.wikimedia.org/wiki/Special:FilePath/Region%20Beta.svg";
    fakeNet.resolve("upload.wikimedia.org", PUBLIC_IP);
    fakeNet.route(commonsPicture(file)!, {
      headers: { "content-type": "image/svg+xml" },
      body: `<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90"><rect width="90" height="90" fill="#06c"/><circle cx="45" cy="45" r="20" fill="#fff"/></svg>`,
    });
    const items = (ids: string[]) =>
      fakeNet.route(WIKIDATA_ENDPOINT, ({ body }) => ({
        headers: { "content-type": "application/sparql-results+json" },
        body: JSON.stringify(
          body!.includes("Region%20Beta") ||
            body!.includes("Region+Beta") ||
            body!.includes("Region Beta")
            ? reply(
                ids.map((id) => ({
                  item: uri(id),
                  name: "Region Beta",
                  country: "SE",
                  logo: file,
                })),
              )
            : reply([]),
        ),
      }));
    const look = (jobs: number) =>
      run({
        state: new Map(),
        companies: [{ slug: "region-beta", name, jobs, country: "SE" }],
        postingOf: async () => ({ page: null, token: "", texts: [] }),
      }).then((state) => state.get("region-beta"));
    items(["Q5"]);
    const found = await look(300);
    expect(found?.logo).toEqual(expect.any(String));
    expect([found?.domain, found?.about.website]).toEqual([undefined, undefined]);
    expect((await look(5))?.logo).toBeUndefined();
    items(["Q5", "Q6"]);
    expect((await look(300))?.logo).toBeUndefined();
  });
  it("goes on when one company's jobs can't be read, and leaves it for the next run", async () => {
    const state = await run({
      state: new Map(),
      postingOf: async ({ slug }) => {
        if (slug === "beta") throw new Error("Job file x: 503");
        return { page: null, token: "", texts: ["Apply at https://acme.com/jobs"] };
      },
    });
    expect([state.get("acme")?.at, state.get("beta")]).toEqual([NOW, undefined]);
  });
  it("keeps the founders pass's note beside a website found by name that it can't prove", async () => {
    const about = { website: "https://beta.com" };
    const before = { at: 1, domain: "beta.com", about, founders: [] };
    const sources = { website: "People Data Labs 2025-07-28", founders: "https://beta.com/" };
    const state = await run({ state: new Map([["beta", { ...before, sources }]]) });
    expect(state.get("beta")).toMatchObject({ domain: "beta.com", sources });
  });

  it("writes a first logo at once and another picture after 30 days, and leaves what is past the run's room for the next run", async () => {
    const DAY = 24 * 60 * 60 * 1_000;
    const draw = async (slug: string, fill: string) => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="${fill}"/><circle cx="40" cy="40" r="20" fill="#fff"/></svg>`;
      fakeNet.html(
        `https://jobs.ashbyhq.com/${slug}`,
        `<script>{"logoSquareImageUrl":"https://app.ashbyhq.com/${slug}.png"}</script>`,
      );
      fakeNet.route(`https://app.ashbyhq.com/${slug}.png`, {
        headers: { "content-type": "image/png" },
        body: [await sharp(Buffer.from(svg)).png().toBuffer()],
      });
    };
    fakeNet.resolve("jobs.ashbyhq.com", PUBLIC_IP);
    fakeNet.resolve("app.ashbyhq.com", PUBLIC_IP);
    await draw("acme", "#c00");
    await draw("beta", "#06c");
    const files = localStore(dir);
    const written: string[] = [];
    const store: typeof files = {
      get: files.get,
      put(bucket, key, bytes) {
        if (key.endsWith(".webp")) written.push(key);
        return files.put(bucket, key, bytes);
      },
    };
    const state = new Map<string, FactsRecord>();
    const read = async (at: number, logoRoom = { fresh: 1, replaced: 1 }, list = companies) => {
      written.length = 0;
      const { logos } = await refreshCompanies({
        companies: list,
        state,
        removals: { companies: [], people: [] },
        store,
        fetcher: new PoliteFetcher(0),
        limit: 10,
        logoRoom,
        now: () => at,
        postingOf: async ({ slug }) => ({
          page: null,
          token: slug,
          texts: [],
          hiring: { source: "ashby", token: slug },
        }),
      });
      return { logos, written: [...written] };
    };

    expect(await read(NOW - DAY, { fresh: 0, replaced: 0 })).toEqual({
      logos: { fresh: 0, replaced: 0, left: 2 },
      written: [],
    });
    expect([...state.values()].some((record) => record.logo || record.logoLeft)).toBe(false);

    expect(await read(NOW)).toEqual({
      logos: { fresh: 1, replaced: 0, left: 1 },
      written: ["company-logos/beta.webp"],
    });
    const first = { acme: "", beta: state.get("beta")!.logo! };
    expect(state.get("beta")).toMatchObject({ logo: expect.any(String), logoAt: NOW });
    expect(state.get("acme")).toMatchObject({ at: NOW, logoLeft: true });
    expect(state.get("acme")?.logo).toBeUndefined();
    state.set("beta", { ...state.get("beta")!, at: 5 });
    expect(dueCompanies(companies, state, 1).map((c) => c.slug)).toEqual(["acme"]);

    expect(await read(NOW + DAY)).toEqual({
      logos: { fresh: 1, replaced: 0, left: 0 },
      written: ["company-logos/acme.webp"],
    });
    first.acme = state.get("acme")!.logo!;
    expect(state.get("acme")).toMatchObject({ logo: expect.any(String), logoAt: NOW + DAY });
    expect(state.get("acme")?.logoLeft).toBeUndefined();

    await draw("acme", "#a0a");
    await draw("beta", "#0a0");
    expect(await read(NOW + 30 * DAY - 1)).toEqual({
      logos: { fresh: 0, replaced: 0, left: 0 },
      written: [],
    });
    expect(state.get("beta")).toMatchObject({ logo: first.beta, logoAt: NOW });

    expect(await read(NOW + 31 * DAY)).toEqual({
      logos: { fresh: 0, replaced: 1, left: 1 },
      written: ["company-logos/beta.webp"],
    });
    expect(state.get("beta")).toMatchObject({ logoAt: NOW + 31 * DAY });
    expect(state.get("beta")?.logo).not.toBe(first.beta);
    expect(state.get("acme")).toMatchObject({
      logo: first.acme,
      logoAt: NOW + DAY,
      logoLeft: true,
    });

    expect(await read(NOW + 32 * DAY)).toEqual({
      logos: { fresh: 0, replaced: 1, left: 0 },
      written: ["company-logos/acme.webp"],
    });
    expect(state.get("acme")?.logoLeft).toBeUndefined();

    const undated = { ...state.get("beta")!, logoAt: undefined };
    state.set("beta", undated);
    await draw("beta", "#06c");
    expect((await read(NOW + 99 * DAY)).written).toEqual([]);
    expect(state.get("beta")).toMatchObject({ logo: undated.logo, logoAt: NOW + 99 * DAY });

    // Past the room, the logo kept longest is the one read again first, not the one that came first.
    await draw("gamma", "#333");
    for (const [slug, days] of Object.entries({ beta: 3, acme: 2, gamma: 1 }))
      state.set(slug, { ...undated, at: NOW, logo: "old", logoAt: days * DAY });
    const three = [...companies, { slug: "gamma", name: "Gamma", jobs: 1 }];
    expect(await read(NOW + 100 * DAY, undefined, three)).toEqual({
      logos: { fresh: 0, replaced: 1, left: 2 },
      written: ["company-logos/beta.webp"],
    });
    expect(state.get("acme")).toMatchObject({ logo: "old", logoAt: 2 * DAY });
    expect(state.get("acme")?.logoLeft).toBeUndefined();
    expect(state.get("gamma")).toMatchObject({ logo: "old", logoAt: DAY, logoLeft: true });
  });

  it("can look only at companies without a logo", async () => {
    const at = NOW - 5;
    const kept = { at, about: {}, founders: [], sources: {} };
    const state = new Map<string, FactsRecord>([
      ["acme", { ...kept, logo: "abc" }],
      ["beta", kept],
    ]);
    await run({ state, withoutLogo: true });
    expect([state.get("acme")?.at, state.get("beta")?.at]).toEqual([at, NOW]);
  });
  it("takes the never seen first, then the oldest, up to the limit", () => {
    const state = new Map([["acme", { at: 5, about: {}, founders: [], sources: {} }]]);
    expect(dueCompanies(companies, state, 10).map((c) => c.slug)).toEqual(["beta", "acme"]);
    state.set("beta", { at: 9, about: {}, founders: [], sources: {} });
    expect(dueCompanies(companies, state, 1).map((c) => c.slug)).toEqual(["acme"]);
  });
  it("never reads a removed company, and takes removed people out of what was kept", async () => {
    const state = await run();
    fakeNet.requests.length = 0;
    await run({ state, removals: { companies: ["acme"], people: [] } });
    expect(fakeNet.urls().some((url) => url.includes("acme"))).toBe(false);
    expect((await readState(localStore(dir))).get("acme")).toEqual({
      at: NOW,
      about: {},
      founders: [],
      sources: {},
    });
    const again = await run({ removals: { companies: [], people: [{ name: "Ada Lovelace" }] } });
    expect(again.get("acme")!.founders.map((f) => f.name)).toEqual(["Grace Hopper"]);
    expect(JSON.stringify([...again])).not.toContain("Lovelace");
  });
  it("keeps the last good record when the site is down, and goes on without Wikidata", async () => {
    const state = await run();
    fakeNet.route("https://acme.com/", { status: 503 });
    await run({ state });
    expect(state.get("acme")).toMatchObject({
      misses: 1,
      founders: [{ name: "Ada Lovelace" }, { name: "Grace Hopper" }],
    });
    fakeNet.html("https://acme.com/", HOME);
    const ask = () => Promise.reject(new Error("down"));
    const without = await run({ state: new Map(), ask });
    expect(without.get("acme")).toMatchObject({ at: 1, about: { website: "https://acme.com" } });
    expect(dueCompanies([...companies, { slug: "new", name: "New", jobs: 1 }], without, 1)).toEqual(
      [{ slug: "new", name: "New", jobs: 1 }],
    );
  });
});

describe("logos", () => {
  const home = new URL("https://acme.com/en/");
  it("asks for the large square icons first", () => {
    const html = `<link rel="icon" href="/favicon.ico"><link rel="icon" type="image/svg+xml" href="/mark.svg">
      <link rel="apple-touch-icon" sizes="180x180" href="touch.png"><link rel="stylesheet" href="/a.css">`;
    expect(iconUrls(html, home).map((url) => url.pathname)).toEqual([
      "/en/touch.png",
      "/mark.svg",
      "/apple-touch-icon.png",
      "/favicon.ico",
    ]);
  });
  it("knows each hiring system's page and the company's own picture on it", () => {
    expect(hiringPage({ source: "greenhouse", token: "acme" })?.url).toBe(
      "https://job-boards.greenhouse.io/acme",
    );
    expect(hiringPage({ source: "workday", token: "acme.wd5/Careers" })).toEqual({
      url: "https://acme.wd5.myworkdayjobs.com/Careers/assets/logo",
      picture: true,
    });
    expect(hiringPage({ source: "teamtailor", token: "jobs.acme.com" })?.url).toBe(
      "https://jobs.acme.com/",
    );
    expect(hiringPage({ source: "jazzhr", token: "acme" })?.url).toBe(
      "https://acme.applytojob.com/apply",
    );
    expect(hiringPage({ source: "workable", token: "acme" })).toEqual({
      url: "https://apply.workable.com/api/v1/accounts/acme",
      accept: "application/json",
    });
    expect(hiringPage({ source: "jobicy", token: "feed" })).toBeNull();
    expect(hiringPage({ source: "ashby", token: "a?b#c" })).toBeNull();
    expect(
      hiringLogos(
        "ashby",
        `"logoWordmarkImageUrl":"https://a.io/w.png","logoSquareImageUrl":"https://a.io/s.png"`,
      ),
    ).toEqual(["https://a.io/s.png", "https://a.io/w.png"]);
    const jazz = "//s3.amazonaws.com/resumator/customer_1/logos/acme.png";
    expect(
      hiringLogos("jazzhr", `<img src="/img/logos/jazzhr-logo.png"><img src="${jazz}" alt="">`),
    ).toEqual([`https:${jazz}`]);
    expect(hiringLogos("jazzhr", `<img src="/img/logos/jazzhr-logo.png">`)).toEqual([]);
    expect(hiringLogos("jobtech", `{"logo_url": "https://a.se/logo.png"}`)).toEqual([
      "https://a.se/logo.png",
    ]);
    expect(
      hiringLogos("lever", `<img alt="Lever logo" src="/img/lever-logo-refresh.svg">`),
    ).toEqual([]);
  });
  it("takes the website a company gave its hiring system, or the careers site it sends people to", () => {
    const board = new URL("https://job-boards.greenhouse.io/acme");
    expect(
      statedDomain("greenhouse", `"logo":{"href":"https://www.acme.com/","url":""}`, board),
    ).toBe("acme.com");
    expect(statedDomain("greenhouse", "", new URL("https://careers.acme.com/"))).toBe("acme.com");
    expect(statedDomain("greenhouse", "", board)).toBeNull();
    const ad = new URL("https://jobsearch.api.jobtechdev.se/ad/1");
    expect(statedDomain("jobtech", `{"employer": {"url": "https://www.acme.se"}}`, ad)).toBe(
      "acme.se",
    );
    expect(statedDomain("jobtech", `{"employer": {"url": null}}`, ad)).toBeNull();
    const hiring = { source: "workday", token: "acme.wd5/Careers" };
    expect(linksToHiring(`href="https://acme.wd5.myworkdayjobs.com/Careers"`, hiring)).toBe(true);
    expect(linksToHiring(`href="https://other.wd5.myworkdayjobs.com/acme"`, hiring)).toBe(false);
  });
  it("reads an old bitmap icon", async () => {
    const side = 32;
    const head = Buffer.alloc(22);
    head.writeUInt32LE(0x00010000, 0);
    head.writeUInt16LE(1, 4);
    head.writeUInt32LE(40 + side * side * 4, 14);
    head.writeUInt32LE(22, 18);
    const info = Buffer.alloc(40);
    info.writeUInt32LE(40, 0);
    info.writeInt32LE(side, 4);
    info.writeInt32LE(side * 2, 8);
    info.writeUInt16LE(1, 12);
    info.writeUInt16LE(32, 14);
    const icon = Buffer.concat([
      head,
      info,
      Buffer.alloc(side * side * 4, Buffer.from([0, 0, 200, 255])),
    ]);
    const made = await logoPicture(icon);
    const pixels = await sharp(made!).raw().toBuffer({ resolveWithObject: true });
    const at = (56 * 112 + 56) * pixels.info.channels;
    expect(pixels.data[at]).toBeGreaterThan(180);
    expect(pixels.data[at + 2]).toBeLessThan(30);
  });
  it("takes a job page's logo only for this company", () => {
    const page = (name: string) =>
      `<script type="application/ld+json">{"@type":"JobPosting","hiringOrganization":{"name":"${name}","logo":"/l.png"}}</script>`;
    expect(jobPageLogo(page("Acme Inc"), home, "Acme")?.href).toBe("https://acme.com/l.png");
    expect(jobPageLogo(page("Other Staffing"), home, "Acme")).toBeNull();
  });
  it("makes a square picture, and refuses empty, tiny, long and unreadable ones", async () => {
    const draw = (width: number, height: number, svg: string) =>
      sharp(
        Buffer.from(
          `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${svg}</svg>`,
        ),
      )
        .png()
        .toBuffer();
    const mark = `<circle cx="20" cy="20" r="12" fill="#fff"/>`;
    const made = await logoPicture(await draw(64, 64, mark));
    expect(await sharp(made!).metadata()).toMatchObject({
      width: 112,
      height: 112,
      format: "webp",
    });
    expect((await sharp(made!).raw().toBuffer())[0]).toBeLessThan(60);
    expect(await logoPicture(await draw(64, 64, ""))).toBeNull();
    expect(await logoPicture(await draw(16, 16, mark))).toBeNull();
    const name = `<rect x="5" y="5" width="290" height="30" fill="#111"/>`;
    expect(await logoPicture(await draw(300, 40, name))).toBeNull();
    expect(await logoPicture(await draw(300, 40, mark))).not.toBeNull();
    expect(await logoPicture(Buffer.from("<html>"))).toBeNull();
  });
});
