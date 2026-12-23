import { describe, expect, it } from "vitest";
import { canonicalQuery, parseBoardQuery, parseCompaniesQuery } from "./query";

const parse = (params: string) => parseBoardQuery(new URLSearchParams(params));

describe("board query", () => {
  it("reads defaults from an empty query", () => {
    const parsed = parse("");
    expect(parsed).toEqual({
      ok: true,
      canonical: "",
      query: {
        q: "",
        where: "",
        company: "",
        posted: "any",
        level: [],
        workplace: [],
        region: [],
        pay: false,
        visa: false,
        sort: "new",
        page: 1,
        companies: false,
        type: [],
        startup: false,
        country: [],
        role: [],
        job: "",
      },
    });
  });

  it("keeps an open job's id without sending it elsewhere", () => {
    const id = "00000000-0000-4000-8000-000000000bb8";
    const parsed = parse(`job=${id}&q=nurse`);
    expect(parsed.ok && parsed.query.job).toBe(id);
    // The answer is the same without it, so the shared copy's address leaves it out.
    expect(parsed.ok && parsed.canonical).toBe("q=nurse");
    expect(parse("job=not-an-id").ok).toBe(false);
  });

  it("writes one canonical form: sorted keys and lists, lowercased text, no defaults", () => {
    const parsed = parse(
      "page=2&workplace=remote,hybrid,remote&q=%20Go%20Engineer%20&level=senior,mid&region=europe&visa=1&posted=any&sort=new&pay=0&utm_source=x",
    );
    if (!parsed.ok) throw new Error(parsed.message);
    expect(parsed.query.workplace).toEqual(["hybrid", "remote"]);
    expect(parsed.canonical).toBe(
      "level=mid%2Csenior&page=2&q=go+engineer&region=europe&visa=1&workplace=hybrid%2Cremote",
    );
    // The canonical form reads back as itself.
    const again = parse(parsed.canonical);
    expect(again.ok && again.canonical).toBe(parsed.canonical);
    expect(again.ok && canonicalQuery(again.query)).toBe(parsed.canonical);
  });

  it.each([
    "posted=week",
    "level=ceo",
    "workplace=remote,space",
    "region=mars",
    "sort=old",
    "page=0",
    "page=501",
    "page=abc",
    "pay=yes",
    "q=a&q=b",
    `q=${"x".repeat(101)}`,
    `where=${"x".repeat(81)}`,
    "company=acme_inc",
    "company=-acme",
  ])("refuses %s", (params) => {
    expect(parse(params).ok).toBe(false);
  });

  it("takes page 500, the cap", () => {
    const parsed = parse("page=500");
    expect(parsed.ok && parsed.query.page).toBe(500);
  });

  it("narrows to one company by its slug", () => {
    const parsed = parse("company=Deutsche-Bank&page=2");
    expect(parsed.ok && parsed.query.company).toBe("deutsche-bank");
    expect(parsed.ok && parsed.canonical).toBe("company=deutsche-bank&page=2");
  });
});

describe("companies query", () => {
  const companies = (params: string) => parseCompaniesQuery(new URLSearchParams(params));

  it("reads defaults and writes one canonical form", () => {
    expect(companies("")).toEqual({
      ok: true,
      canonical: "",
      query: {
        q: "",
        posted: "any",
        level: [],
        workplace: [],
        region: [],
        pay: false,
        visa: false,
        type: [],
        startup: false,
        country: [],
        role: [],
        size: [],
        sort: "jobs",
        page: 1,
      },
    });
    const parsed = companies("sort=name&region=europe,latam&q=%20Bank%20&page=3&sort2=x");
    expect(parsed.ok && parsed.canonical).toBe("page=3&q=bank&region=europe%2Clatam&sort=name");
    expect(companies("sort=jobs&page=1").ok && companies("sort=jobs&page=1")).toMatchObject({
      canonical: "",
    });
  });

  it("reads the job filters and sizes, in one canonical order", () => {
    const parsed = companies(
      "startup=1&size=201,1-10&role=sales,data&country=us,de&workplace=remote&posted=7d&sort=pay&visa=0",
    );
    expect(parsed.ok && parsed.canonical).toBe(
      "country=DE%2CUS&posted=7d&role=data%2Csales&size=1-10%2C201&sort=pay&startup=1&workplace=remote",
    );
  });

  it("reads a kind of work that was merged into another one by its old name", () => {
    const parsed = companies("role=media,business,sales");
    expect(parsed.ok && parsed.canonical).toBe("role=design%2Coperations%2Csales");
  });

  it("reads a group of kinds by its name, and writes all of its kinds as that name", () => {
    const tech = companies("role=tech");
    expect(tech.ok && tech.query.role).toEqual(["data", "engineering", "product"]);
    expect(tech.ok && tech.canonical).toBe("role=tech");
    const listed = companies("role=product,sales,engineering,data");
    expect(listed.ok && listed.canonical).toBe("role=sales%2Ctech");
    const some = companies("role=engineering,data");
    expect(some.ok && some.canonical).toBe("role=data%2Cengineering");
  });

  it.each([
    "sort=best",
    "size=12",
    "role=wizard",
    "country=XX1",
    "region=mars",
    "page=0",
    "page=2001",
    "q=a&q=b",
  ])("refuses %s", (params) => {
    expect(companies(params).ok).toBe(false);
  });
});
