import { describe, expect, it } from "vitest";
import { JobReadError } from "@/features/jobs/lib/posting/errors";
import { foundersPass } from "./bulk-founders";
import { parseHtml } from "./html";
import { founderRole, personName } from "./names";
import { aboutPages, foundersOn, foundersSaid, siteFounders } from "./site";
import type { FactsRecord, Removals } from "./types";

const names = (html: string, home = false) =>
  foundersOn(parseHtml(html), "Acme", home).map(({ name, role }) => `${name}: ${role}`);

describe("reading founders", () => {
  it("knows a name with titles, degrees, nicknames, initials or in capitals", () => {
    for (const [text, name] of [
      ["Prof. Dr. Ada Lovelace", "Ada Lovelace"],
      ["Ada Lovelace, CPA/MBA", "Ada Lovelace"],
      ["Ada “Ace” Lovelace", "Ada Lovelace"],
      ["TJ Parker", "TJ Parker"],
      ["GRACE HOPPER", "Grace Hopper"],
    ])
      expect(personName(text!)).toBe(name);
    for (const text of ["North America", "Made It Possible", "READ MORE", "Spine Surgeon"])
      expect(personName(text)).toBeNull();
  });
  it("knows the role in other languages, and whose it is", () => {
    expect(founderRole("Gründerin & Geschäftsführerin", "Acme")).toBe(
      "Founder and managing director",
    );
    expect(founderRole("Co-fondateur et CTO", "Acme")).toBe("Co-founder and CTO");
    expect(founderRole("Medgrundare", "Acme")).toBe("Co-founder");
    expect(founderRole("CEO & Co-founder di Acme", "Acme")).toBe("CEO and co-founder");
    expect(founderRole("Founder of Growth Partner", "Acme")).toBeNull();
  });
  it("reads sentences about this company only", () => {
    const said = (text: string, own = true) =>
      foundersSaid(text, "Acme GmbH", own).map(({ name }) => name);
    const both = ["Ada Lovelace", "Grace Hopper"];
    for (const text of [
      "Acme was founded in 2012 by Ada Lovelace and Grace Hopper in London.",
      "Acme was founded by industry veterans, Ada Lovelace and Grace Hopper, and grew.",
      "Our founders, Dr. Ada Lovelace and Prof. Grace Hopper. Our alumni",
      "Founded in 2012 by Ada Lovelace and Grace Hopper, we build rockets.",
      "Acme grundades 2010 av Ada Lovelace och Grace Hopper.",
      "Acme wurde 2015 von Ada Lovelace und Grace Hopper gegründet.",
      "When Ada Lovelace and Grace Hopper founded Acme in 2009",
      "In 1909, Ada Lovelace and Grace Hopper founded Acme.",
    ])
      expect(said(text), text).toEqual(both);
    expect(foundersSaid("Ada Lovelace is the co-founder and CEO of Acme.", "Acme", false)).toEqual([
      { name: "Ada Lovelace", role: "Co-founder and CEO" },
    ]);
    for (const text of [
      "Acme was founded by former Goldman Sachs engineers.",
      "Acme was founded by researchers at Carnegie Mellon in 2010.",
      "Ada Lovelace is the co-founder and CEO of Other.",
      "Other was founded by Ada Lovelace.",
    ])
      expect(said(text), text).toEqual([]);
    expect(said("Our founder, Ada Lovelace, says hello.", false)).toEqual([]);
    expect(said("Co-founder and CEO, Harbor Freight")).toEqual([]);
  });
  it("reads a founders section up to the next heading, and a card written twice", () => {
    const section =
      "<h2>Our Founders</h2><h3>Ada Lovelace</h3><p>CEO & Co-founder</p><h3>Grace Hopper</h3><p>Advisors</p><h3>Alan Turing</h3>";
    expect(names(section)).toEqual(["Ada Lovelace: CEO and co-founder", "Grace Hopper: Founder"]);
    const twice = "<b>Ada Lovelace</b><b>Ada Lovelace</b><i>Founder</i><i>Founder</i>";
    expect(names(`<div><div>${twice}</div></div>`)).toEqual(["Ada Lovelace: Founder"]);
  });
  it("puts a name together that stands in two pieces", () => {
    const card = (first: string, last: string, role: string) =>
      `<div><b>${first}</b><b>${last}</b><i>${role}</i></div>`;
    const team = `<div>${card("Ada", "Lovelace", "Founder")}${card("Mary", "Wollstonecraft Shelley", "Editor")}</div>`;
    expect(names(team)).toEqual(["Ada Lovelace: Founder"]);
  });
  it("leaves out a page with two CEOs: a board lists the founders of other companies", () => {
    const board = (role: string) =>
      `<div><b>Ada Lovelace</b><i>Founder & CEO</i></div><div><b>Grace Hopper</b><i>${role}</i></div>`;
    expect(names(board("Founder and CEO"))).toEqual([]);
    expect(names(board("Co-founder and CTO"))).toHaveLength(2);
  });
  it("trusts a home page only in its team section, or where the company is named", () => {
    const card = (name: string, role: string) =>
      `<div><div><b>${name}</b><i>${role}</i></div></div>`;
    const home = `${card("Alan Turing", "Founder & CEO")}<h2>Our team</h2>${card("Ada Lovelace", "Founder")}
      <h2>Loved by</h2>${card("Mary Shelley", "Founder")}${card("Grace Hopper", "Co-founder, Acme")}`;
    expect(names(home, true)).toEqual(["Ada Lovelace: Founder", "Grace Hopper: Co-founder"]);
  });
  it("reads structured data by reference and by job title, unless it works for another", () => {
    const data = (graph: unknown) =>
      `<script type="application/ld+json">${JSON.stringify({ "@graph": graph })}</script>`;
    const person = (name: string, more: object) => ({ "@type": "Person", name, ...more });
    const html = data([
      { "@type": "MedicalBusiness", name: "Acme", founder: { "@id": "#ada" } },
      person("Ada Lovelace", { "@id": "#ada" }),
      person("Grace Hopper", { jobTitle: "Co-Founder" }),
      person("Alan Turing", { jobTitle: "Founder", worksFor: { name: "Other" } }),
    ]);
    expect(names(html)).toEqual(["Ada Lovelace: Founder", "Grace Hopper: Co-founder"]);
    expect(names(html, true)).toEqual(["Ada Lovelace: Founder"]);
  });
  it("finds the pages in other languages, and tries two addresses when no link shows", () => {
    const pages = (html: string) =>
      aboutPages(parseHtml(html), new URL("https://acme.se/")).map(({ pathname }) => pathname);
    expect(pages('<a href="/om-oss">Om oss</a><a href="/about-acme">x</a>')).toEqual([
      "/om-oss",
      "/about-acme",
    ]);
    expect(pages('<a href="/pricing">Pricing</a>')).toEqual(["/about", "/team"]);
  });
  it("puts the pages together: the fuller role, one person once", () => {
    const doc = (html: string) => parseHtml(html);
    expect(
      siteFounders(
        [
          { url: "/", doc: doc("") },
          { url: "/about", doc: doc("<p>Acme was founded by Ada Lovelace.</p>") },
          { url: "/team", doc: doc("<div><b>Ada Lovelace</b><i>Founder & CEO</i></div>") },
        ],
        "Acme",
      ),
    ).toEqual([{ name: "Ada Lovelace", role: "Founder and CEO", url: "/about" }]);
  });
});

describe("the founders pass", () => {
  const SITES: Record<string, string> = {
    "https://acme.com/": '<title>Acme</title><a href="/team">Team</a>',
    "https://acme.com/team":
      "<div><b>Ada Lovelace</b><i>Co-founder</i></div><div><b>Alan Turing</b><i>Founder</i></div>",
    "https://beta.com/": '<title>Somebody else</title><a href="/team">Team</a>',
    "https://beta.com/team": "<div><b>Grace Hopper</b><i>Founder</i></div>",
  };
  const record = (domain: string, more: Partial<FactsRecord> = {}): FactsRecord => ({
    at: 1,
    domain,
    about: { website: `https://${domain}` },
    founders: [],
    sources: { website: "job post" },
    ...more,
  });
  const run = async (
    state: Map<string, FactsRecord>,
    removals: Removals = { companies: [], people: [] },
  ) => {
    const asked: string[] = [];
    const result = await foundersPass({
      companies: [...state].map(([slug]) => ({ slug, name: slug })),
      state,
      removals,
      deadline: Infinity,
      fetcher: {
        page: async (url) => {
          const at = new URL(url);
          asked.push(at.href);
          const body = SITES[at.href];
          if (body === undefined) throw new JobReadError("not_found");
          return { url: at, body };
        },
      },
    });
    return { result, asked };
  };

  it("reads each known website once, and keeps who was known before", async () => {
    const known = { name: "Ada Lovelace", role: "Founder", profile: "https://x.com/ada" };
    const state = new Map([
      [
        "acme",
        record("acme.com", { founders: [known], sources: { "founder:Ada Lovelace": "Q1" } }),
      ],
      ["nosite", { at: 1, about: {}, founders: [], sources: {} }],
      ["fresh", record("fresh.com", { at: Date.UTC(2027, 0, 1) })],
    ]);
    const { result } = await run(state);
    expect(result).toEqual({ read: 1, found: 1, left: 0 });
    expect(state.get("acme")!.founders).toEqual([
      { ...known, role: "Co-founder" },
      { name: "Alan Turing", role: "Founder" },
    ]);
    expect(state.get("acme")!.sources).toMatchObject({
      founders: "https://acme.com/",
      "founder:Ada Lovelace": "https://acme.com/team",
    });
    expect((await run(state)).asked).toEqual([]);
  });
  it("takes nobody from a website found by name that doesn't say it is the company's", async () => {
    const state = new Map([["Beta", record("beta.com", { sources: { website: "Q2" } })]]);
    await run(state);
    expect(state.get("Beta")!.founders).toEqual([]);
  });
  it("reads a website the first pass found by name, however lately its company was looked at", async () => {
    const at = Date.UTC(2027, 0, 1);
    const state = new Map([["acme", record("acme.com", { at, sources: { website: "Q2" } })]]);
    expect((await run(state)).result).toEqual({ read: 1, found: 1, left: 0 });
    expect((await run(state)).asked).toEqual([]);
  });
  it("leaves out who asked to be", async () => {
    const state = new Map([
      ["acme", record("acme.com")],
      ["Beta", record("beta.com")],
    ]);
    const { asked } = await run(state, { companies: ["Beta"], people: [{ name: "Ada Lovelace" }] });
    expect(state.get("acme")!.founders.map(({ name }) => name)).toEqual(["Alan Turing"]);
    expect(asked.some((url) => url.includes("beta"))).toBe(false);
  });
  it("tries a site that didn't answer again the next time", async () => {
    const state = new Map([["gone", record("gone.com")]]);
    await run(state);
    expect((await run(state)).asked).toEqual(["https://gone.com/"]);
  });
});
