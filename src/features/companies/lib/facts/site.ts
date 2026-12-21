import { COUNTRY_CODES, countryName } from "@/features/eligibility/lib/places";
import { citiesNamed, cityKey } from "@/features/jobs/lib/geo/cities";
import { registrable } from "./domain";
import { attr, inside, metaContent, titleOf, type Doc, type El, type Text } from "./html";
import { founderRole, mentions, personName, profileUrl, sameName } from "./names";
import type { Founder } from "./types";

// What a company's own pages say, read strictly: structured data, and people whose card holds one name and a role
// that is only a founder's role. No prose is kept.

const MAX_FOUNDERS = 6;
const MAX_MENTIONS = 200;
export const MAX_PAGES = 3;

type Node = Record<string, unknown>;
const isNode = (value: unknown): value is Node => typeof value === "object" && value !== null;
const textOf = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : value ? [value] : []);

function organizations(doc: Doc, company: string): Node[] {
  const out: Node[] = [];
  const walk = (value: unknown, depth: number) => {
    if (Array.isArray(value)) return value.forEach((item) => walk(item, depth));
    if (!isNode(value) || depth > 3) return;
    const types = listOf(value["@type"]).map(textOf);
    if (
      types.some((type) =>
        /^(?:Organization|Corporation|LocalBusiness|OnlineBusiness)$/.test(type),
      ) &&
      [value.name, value.legalName, value.alternateName]
        .flatMap(listOf)
        .some((n) => sameName(textOf(n), company))
    )
      out.push(value);
    for (const key of ["@graph", "publisher", "mainEntity", "about"]) walk(value[key], depth + 1);
  };
  doc.jsonLd.forEach((value) => walk(value, 0));
  return out;
}

// Whether this home page says it is the company's.
export function isCompanySite(doc: Doc, company: string): boolean {
  return (
    organizations(doc, company).length > 0 ||
    [
      titleOf(doc),
      metaContent(doc, "og:site_name"),
      metaContent(doc, "og:title"),
      metaContent(doc, "application-name"),
    ].some((text) => text !== "" && mentions(text, company))
  );
}

// By the last part of the address: "/password-management" is a product.
const PAGES: [RegExp, number][] = [
  [/^(?:our-|the-|meet-the-)?(?:co-?)?founders?$/, 0],
  [/^(?:our-|the-|meet-the-|meet-our-|about-)?team$/, 1],
  [/^(?:our-|the-)?(?:leadership|management)(?:-team)?$/, 2],
  [/^(?:about(?:-us|-company|-the-company)?|who-we-are|our-story|(?:ueber|uber)-uns|a-propos)$/, 3],
  [/^(?:company|our-company|story|people|our-people)$/, 4],
];

// The site's own careers page, linked from its home page.
export function careersPage(doc: Doc, home: URL): URL | null {
  for (const { href } of doc.links)
    try {
      const url = new URL(href, home);
      if (
        /^https?:$/.test(url.protocol) &&
        registrable(url.hostname) === registrable(home.hostname) &&
        /(?:^|[/.])(?:careers?|jobs|join-us|work-with-us)(?:[/.]|$)/i.test(
          url.hostname + url.pathname,
        )
      )
        return url;
    } catch {
      // Not an address.
    }
  return null;
}

// The site's own founders, team, leadership and about pages, linked from its home page.
export function aboutPages(doc: Doc, home: URL): URL[] {
  const found = new Map<string, { url: URL; rank: number }>();
  for (const { href } of doc.links) {
    let url: URL;
    try {
      url = new URL(href, home);
    } catch {
      continue;
    }
    url.hash = "";
    url.search = "";
    const path = url.pathname
      .toLowerCase()
      .replace(/_/g, "-")
      .replace(/\.html?$/, "");
    if (!/^https?:$/.test(url.protocol) || registrable(url.hostname) !== registrable(home.hostname))
      continue;
    if (path.split("/").filter(Boolean).length > 3) continue;
    if (
      /blog|news|press|product|solution|customer|case|career|job|legal|docs|event|\.(?:pdf|jpe?g|png)$/.test(
        path,
      )
    )
      continue;
    const last = path.split("/").filter(Boolean).at(-1) ?? "";
    const rank = PAGES.find(([pattern]) => pattern.test(last))?.[1];
    if (rank !== undefined && !found.has(url.href)) found.set(url.href, { url, rank });
  }
  return [...found.values()]
    .sort((a, b) => a.rank - b.rank || a.url.pathname.length - b.url.pathname.length)
    .slice(0, MAX_PAGES)
    .map(({ url }) => url);
}

// Other people's founders: customers, investors, advisors, boards, portfolios, past staff.
const OTHERS =
  /testimonial|quote|review|customer|client|investor|advis[eo]r|backe[dr]|angel|portfolio|case-stud|alumni|partner|loved by|trusted|board of|what .* sa(?:y|id)|former|in memor/i;
const contextOf = (el: El) =>
  `${attr(el.attrs, "class")} ${attr(el.attrs, "id")} ${attr(el.attrs, "aria-label")}`;

function isOthers(doc: Doc, node: Text, at: number): boolean {
  for (let el: El | null = node.parent; el; el = el.parent)
    if (
      el.tag === "blockquote" ||
      (el.tag !== "body" && el.tag !== "html" && OTHERS.test(contextOf(el)))
    )
      return true;
  for (let i = at - 1; i >= 0; i--) {
    const text = doc.texts[i]!;
    for (let el: El | null = text.parent; el; el = el.parent)
      if (/^h[1-4]$/.test(el.tag)) {
        if (personName(text.text)) break;
        return OTHERS.test(text.text);
      }
  }
  return false;
}

// The texts of an element that holds text number `at`: they stand in a row, as the page does.
function textsIn(doc: Doc, el: El, at: number): Text[] {
  let from = at;
  while (from > 0 && inside(doc.texts[from - 1]!, el)) from--;
  let to = at + 1;
  while (to < doc.texts.length && inside(doc.texts[to]!, el)) to++;
  return doc.texts.slice(from, to);
}

// The people this page names as founders. One card (the smallest element around the role that holds a name) must
// hold exactly one name; a page that is ambiguous anywhere it matters gives nobody there.
export function foundersOn(doc: Doc, company: string): Founder[] {
  const out = new Map<string, Founder>();
  const add = (name: string, role: string, card: El | null) => {
    if (sameName(name, company) || out.has(name)) return;
    const links = new Set<string>();
    if (card)
      for (const { href, el } of doc.links)
        if (inside(el, card)) {
          const profile = profileUrl(href);
          if (profile) links.add(profile);
        }
    const all = [...links];
    const linkedin = all.filter((link) => link.includes("linkedin.com"));
    const profile =
      linkedin.length === 1
        ? linkedin[0]
        : linkedin.length === 0 && all.length === 1
          ? all[0]
          : undefined;
    out.set(name, { name, role, ...(profile ? { profile } : {}) });
  };
  const said = (node: Text) => /founder/i.test(node.text) && node.text.length <= 140;
  // A page that says it this often lists other companies' founders, and each one costs a search of the page.
  const often = doc.texts.filter(said).length > MAX_MENTIONS;
  doc.texts.forEach((node, at) => {
    if (often || !said(node)) return;
    // "Ada Lovelace, Co-founder & CEO" in one piece of text.
    const joined = /^([^,–—|:(]+?)\s*(?:,|–|—|\||:|\s-\s|\()\s*(.+?)\)?$/.exec(node.text);
    const joinedName = joined ? personName(joined[1]!) : null;
    if (joined && joinedName) {
      const role = founderRole(joined[2]!, company);
      if (role && !isOthers(doc, node, at)) add(joinedName, role, node.parent);
      return;
    }
    const role = founderRole(node.text, company);
    if (!role || isOthers(doc, node, at)) return;
    let card: El | null = node.parent;
    for (let up = 0; card && up < 7 && card.tag !== "body"; up++, card = card.parent) {
      const texts = textsIn(doc, card, at);
      const names = new Set(
        texts.map((text) => personName(text.text)).filter((name) => name !== null),
      );
      if (names.size === 0) continue;
      // One name, and no second founder's role beside it (a list whose names we could not read).
      const roles = texts.filter((text) => founderRole(text.text, company)).length;
      if (names.size === 1 && roles === 1) add([...names][0]!, role, card);
      return;
    }
  });
  for (const org of organizations(doc, company))
    for (const person of [...listOf(org.founder), ...listOf(org.founders)]) {
      const name = personName(textOf(isNode(person) ? person.name : person));
      if (
        !name ||
        out.has(name) ||
        (isNode(person) && listOf(person["@type"]).includes("Organization"))
      )
        continue;
      const links = isNode(person)
        ? listOf(person.sameAs).flatMap((url) => profileUrl(textOf(url)) ?? [])
        : [];
      out.set(name, {
        name,
        role: "Founder",
        ...(links.length === 1 ? { profile: links[0] } : {}),
      });
    }
  // A page with more founders than a company has lists someone else's (a fund's, a school's).
  return out.size > MAX_FOUNDERS ? [] : [...out.values()];
}

const yearOk = (year: number, now: number) =>
  year >= 1600 && year <= new Date(now).getUTCFullYear();
const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function country(value: unknown): string {
  const text = textOf(isNode(value) ? value.name : value);
  return (COUNTRY_CODES as readonly string[]).includes(text)
    ? countryName(text)
    : /^\p{Lu}[\p{L} ]{3,40}$/u.test(text)
      ? text
      : "";
}

export type SiteFacts = {
  founded?: { value: number; url: string };
  hq?: { value: string; url: string };
};

// A known city, "Washington, D.C." included.
export const isCity = (name: string): boolean =>
  [name, name.split(",")[0]!].some((part) => citiesNamed(cityKey(part)).length > 0);

// Founding year and headquarters, with the page each was read on, when structured data or else a plain sentence about
// the company itself gives one value.
export function siteFacts(
  pages: readonly { url: string; doc: Doc }[],
  company: string,
  now: number,
): SiteFacts {
  const who = `(?:we|our company|the company|${escaped(company)})`;
  const founded = new RegExp(
    `(?:^|[.!?]\\s+)(?:${who}\\s+(?:was|were)\\s+)?(?:founded|established)\\s+in\\s+((?:1[6-9]|20)\\d\\d)\\b`,
    "gi",
  );
  const based = new RegExp(
    `(?:^|[.!?]\\s+)(?:${who}(?:\\s+(?:is|are)|['’]re)\\s+)?headquartered\\s+in\\s+(\\p{Lu}[\\p{L}.'’ -]{1,30}?)(?:,\\s*(\\p{Lu}[\\p{L} ]{1,24}))?(?=[.,;]|\\s+(?:and|with)\\b|$)`,
    "giu",
  );
  // Value -> the first page that gives it.
  const data = { years: new Map<number, string>(), places: new Map<string, string>() };
  const prose = { years: new Map<number, string>(), places: new Map<string, string>() };
  const note = <T>(map: Map<T, string>, value: T, url: string) => {
    if (!map.has(value)) map.set(value, url);
  };
  for (const { url, doc } of pages) {
    for (const org of organizations(doc, company)) {
      const year = Number(/^\d{4}/.exec(textOf(org.foundingDate))?.[0]);
      if (yearOk(year, now)) note(data.years, year, url);
      const address = listOf(org.address);
      const only = address.length === 1 && isNode(address[0]) ? address[0] : null;
      const city = textOf(only?.addressLocality);
      if (city && isCity(city))
        note(data.places, [city, country(only?.addressCountry)].filter(Boolean).join(", "), url);
    }
    for (const { text } of doc.texts) {
      for (const match of text.matchAll(founded))
        if (yearOk(Number(match[1]), now)) note(prose.years, Number(match[1]), url);
      for (const match of text.matchAll(based))
        if (/^\p{Lu}/u.test(match[1]!) && isCity(match[1]!))
          note(prose.places, [match[1], match[2]].filter(Boolean).join(", "), url);
    }
  }
  const one = <T>(first: Map<T, string>, then: Map<T, string>) => {
    const from = first.size > 0 ? first : then;
    if (from.size !== 1) return undefined;
    const [value, url] = [...from][0]!;
    return { value, url };
  };
  const year = one(data.years, prose.years);
  const hq = one(data.places, prose.places);
  return { ...(year ? { founded: year } : {}), ...(hq ? { hq } : {}) };
}
