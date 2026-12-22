import { createHash } from "node:crypto";
import { JobReadError } from "@/features/jobs/lib/posting/errors";
import { registrable } from "./domain";
import { compact, coreName, personName, profileUrl, sameName } from "./names";
import { isCity } from "./site";
import type { Fetcher } from "./refresh";
import type { CompanyAbout, Founder } from "./types";

// Wikidata's facts (CC0) for companies whose website we already know. Wikidata's own query service and API are closed
// to bots in its robots.txt, so this asks QLever (University of Freiburg), which serves the same public dump. An item
// counts only when its official website is on the company's domain, its name is the company's, it is an organization
// that still exists, and no second item fits.

export const WIKIDATA_ENDPOINT = "https://qlever.dev/api/wikidata";
// The mirror gives one client 30 seconds of work a minute, and at times takes no connection for minutes. So: after an
// answer we rest as long as it took, after a refusal a whole minute, after a lost line 1, 4, 16, 64 and 256 seconds.
const TIMEOUT_MS = 30_000;
const TRIES = 6;
const WAIT_MS = 1_000;
// One question costs it about the same for 40 items as for 1,000, and its answer must stay under 2 MB (fetch.ts).
const FACT_ITEMS = 1_000;
const REFUSED_MS = 61_000;

export type SparqlReply = { results: { bindings: Record<string, { value: string }>[] } };
export type Ask = (query: string) => Promise<SparqlReply>;
export type Wanted = { slug: string; names: string[]; domain: string; home?: string };
export type WikidataMatch = {
  item: string;
  about: CompanyAbout;
  founders: Founder[];
  // Its logo's picture on Wikimedia Commons.
  logo?: string;
};

export function wikidataAsk(fetcher: Fetcher): Ask {
  let free = 0;
  return async (query) => {
    for (let left = TRIES; ; left--) {
      const wait = free - Date.now();
      if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
      const started = Date.now();
      try {
        const { body } = await fetcher.page(WIKIDATA_ENDPOINT, {
          accept: "application/sparql-results+json",
          post: { type: "application/sparql-query", body: query },
          timeoutMs: TIMEOUT_MS,
        });
        free = 2 * Date.now() - started;
        return JSON.parse(body) as SparqlReply;
      } catch (error) {
        const refused = error instanceof JobReadError && error.detail === "http_429";
        free = Date.now() + (refused ? REFUSED_MS : WAIT_MS * 4 ** (TRIES - left));
        if (left === 1) throw error;
      }
    }
  };
}

const PREFIXES = `PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX p: <http://www.wikidata.org/prop/>
PREFIX psv: <http://www.wikidata.org/prop/statement/value/>
PREFIX wikibase: <http://wikiba.se/ontology#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX schema: <http://schema.org/>
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
`;
const ENGLISH = `FILTER(lang(?v) = "en" || lang(?v) = "mul")`;

export function sitesOf({ domain, home }: Pick<Wanted, "domain" | "home">): string[] {
  const hosts = new Set([domain, `www.${domain}`]);
  if (home && registrable(home) === domain) hosts.add(home);
  return [...hosts].flatMap((host) =>
    ["https", "http"].flatMap((scheme) => [`${scheme}://${host}`, `${scheme}://${host}/`]),
  );
}

const itemsQuery = (
  wanted: readonly Wanted[],
) => `${PREFIXES}SELECT DISTINCT ?item ?site ?k ?v WHERE {
  VALUES ?site { ${wanted
    .flatMap(sitesOf)
    .map((site) => `<${site}>`)
    .join(" ")} }
  ?item wdt:P856 ?site . ?item wdt:P31/wdt:P279* wd:Q43229 .
  { ?item rdfs:label ?v . ${ENGLISH} BIND("name" AS ?k) }
  UNION { ?item skos:altLabel ?v . ${ENGLISH} BIND("name" AS ?k) }
  UNION { ?item wdt:P576 ?v . BIND("ended" AS ?k) }
}`;

const factsQuery = (
  items: readonly string[],
) => `${PREFIXES}SELECT DISTINCT ?item ?k ?v ?x ?y ?z WHERE {
  VALUES ?item { ${items.map((item) => `wd:${item}`).join(" ")} }
  { ?item schema:description ?v . FILTER(lang(?v) = "en") BIND("summary" AS ?k) }
  UNION { ?item p:P571 ?s . ?s a wikibase:BestRank . ?s psv:P571 ?t . ?t wikibase:timeValue ?v . ?t wikibase:timePrecision ?x . BIND("founded" AS ?k) }
  UNION { ?item wdt:P159 ?h . ?h rdfs:label ?v . FILTER(lang(?v) = "en") OPTIONAL { ?h wdt:P17 ?c . ?c rdfs:label ?x . FILTER(lang(?x) = "en") } BIND("hq" AS ?k) }
  UNION { ?item wdt:P452 ?i . ?i rdfs:label ?v . FILTER(lang(?v) = "en") BIND("industry" AS ?k) }
  UNION { ?item wdt:P112 ?f . ?f wdt:P31 wd:Q5 . ?f rdfs:label ?v . FILTER(lang(?v) = "en") OPTIONAL { ?f wdt:P6634 ?x } OPTIONAL { ?f wdt:P2002 ?y } BIND("founder" AS ?k) BIND(?f AS ?z) }
  UNION { ?item wdt:P154 ?v . BIND("logo" AS ?k) }
}`;

// Where Commons keeps a file: its pages are closed to bots, the pictures themselves are not.
export function commonsPicture(uri: string): string | null {
  try {
    const name = decodeURIComponent(uri.slice(uri.lastIndexOf("/") + 1)).replace(/ /g, "_");
    if (!/\.(?:svg|png|jpe?g|webp)$/i.test(name)) return null;
    const hash = createHash("md5").update(name).digest("hex");
    return `https://upload.wikimedia.org/wikipedia/commons/${hash[0]}/${hash.slice(0, 2)}/${encodeURIComponent(name)}`;
  } catch {
    return null;
  }
}

// An employer known only from a public register: its exact name and the country of its jobs.
export type Named = { slug: string; name: string; country: string };

// The languages a country's organizations are named in, beside English.
const LANGUAGES: Record<string, readonly string[]> = {
  SE: ["sv"],
  CZ: ["cs"],
  TW: ["zh", "zh-tw", "zh-hant"],
  DE: ["de"],
  FR: ["fr"],
  NO: ["nb"],
};

// "REGION STOCKHOLM" as "Region Stockholm" and "Region stockholm" too: registers write names in capitals.
function namesAsWritten(name: string): string[] {
  const text = name.replace(/["\\\s]+/g, " ").trim();
  if (text !== text.toUpperCase() || !/\p{Lu}{4}/u.test(text)) return [text, coreName(text)];
  const lower = text.toLowerCase();
  const first = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);
  return [...new Set([text, lower.split(" ").map(first).join(" "), first(lower)])];
}

export const namedQuery = (
  wanted: readonly Named[],
) => `${PREFIXES}SELECT DISTINCT ?item ?name ?country ?logo ?site ?ended WHERE {
  VALUES ?name { ${[
    ...new Set(
      wanted.flatMap(({ name, country }) =>
        namesAsWritten(name).flatMap((written) =>
          ["en", "mul", ...(LANGUAGES[country] ?? [])].map((lang) => `"${written}"@${lang}`),
        ),
      ),
    ),
  ].join(" ")} }
  { ?item rdfs:label ?name } UNION { ?item skos:altLabel ?name }
  ?item wdt:P17/wdt:P297 ?country . ?item wdt:P31/wdt:P279* wd:Q43229 .
  OPTIONAL { ?item wdt:P154 ?logo } OPTIONAL { ?item wdt:P856 ?site } OPTIONAL { ?item wdt:P576 ?ended }
}`;

// alone: no other country has a living organization of that name.
export type NamedMatch = { item: string; logo?: string; domain?: string; alone: boolean };

// slug -> the one living organization in that country with exactly that name.
export function matchNamed(wanted: readonly Named[], reply: SparqlReply): Map<string, NamedMatch> {
  type Item = { countries: Set<string>; logos: Set<string>; sites: Set<string>; ended: boolean };
  const nameKey = (name: string) => compact(coreName(name));
  const items = new Map<string, Map<string, Item>>();
  for (const row of reply.results.bindings) {
    const key = nameKey(row.name!.value);
    const named = items.get(key) ?? new Map<string, Item>();
    items.set(key, named);
    const id = itemId(row.item!.value);
    const item = named.get(id) ?? {
      countries: new Set(),
      logos: new Set(),
      sites: new Set(),
      ended: false,
    };
    named.set(id, item);
    item.countries.add(row.country!.value);
    if (row.logo) item.logos.add(row.logo.value);
    const domain = row.site && URL.canParse(row.site.value) && new URL(row.site.value).hostname;
    if (domain) item.sites.add(registrable(domain) ?? "");
    if (row.ended) item.ended = true;
  }
  const out = new Map<string, NamedMatch>();
  for (const { slug, name, country } of wanted) {
    const living = [...(items.get(nameKey(name)) ?? [])].filter(([, item]) => !item.ended);
    const here = living.filter(([, item]) => item.countries.has(country));
    if (here.length !== 1) continue;
    const [item, { logos, sites }] = here[0]!;
    const logo = [...logos].sort().map(commonsPicture).find(Boolean);
    const [domain] = sites;
    out.set(slug, {
      item,
      ...(logo ? { logo } : {}),
      ...(domain && sites.size === 1 ? { domain } : {}),
      alone: living.length === 1,
    });
  }
  return out;
}

const itemId = (uri: string) => /Q\d+$/.exec(uri)?.[0] ?? "";
export const sentence = (text: string) => (text ? text[0]!.toUpperCase() + text.slice(1) : text);

// slug -> the one item that is this company.
export function matchItems(wanted: readonly Wanted[], reply: SparqlReply): Map<string, string> {
  const items = new Map<string, { domains: Set<string>; names: Set<string>; ended: boolean }>();
  for (const row of reply.results.bindings) {
    const id = itemId(row.item!.value);
    const item = items.get(id) ?? { domains: new Set(), names: new Set(), ended: false };
    items.set(id, item);
    const domain = registrable(new URL(row.site!.value).hostname);
    if (domain) item.domains.add(domain);
    if (row.k?.value === "name") item.names.add(row.v!.value);
    if (row.k?.value === "ended") item.ended = true;
  }
  const out = new Map<string, string>();
  for (const { slug, domain, names } of wanted) {
    const fits = [...items].filter(
      ([, item]) =>
        !item.ended &&
        item.domains.has(domain) &&
        names.some((name) => [...item.names].some((other) => sameName(name, other))),
    );
    if (fits.length === 1) out.set(slug, fits[0]![0]);
  }
  return out;
}

export function readFacts(reply: SparqlReply): Map<string, Omit<WikidataMatch, "item">> {
  type Raw = {
    summary: string;
    years: Set<number>;
    hq: Map<string, Set<string>>;
    industries: Set<string>;
    founders: Map<string, { name: string; linkedin: Set<string>; x: Set<string> }>;
    logos: Set<string>;
  };
  const items = new Map<string, Raw>();
  for (const row of reply.results.bindings) {
    const id = itemId(row.item!.value);
    const raw: Raw = items.get(id) ?? {
      summary: "",
      years: new Set(),
      hq: new Map(),
      industries: new Set(),
      founders: new Map(),
      logos: new Set(),
    };
    items.set(id, raw);
    const value = row.v!.value;
    if (row.k!.value === "summary") raw.summary = value;
    // Precision 9 is a year; a decade or a century is not a founding year.
    if (row.k!.value === "founded" && Number(row.x?.value) >= 9)
      raw.years.add(Number(/^\d{4}/.exec(value)?.[0]));
    if (row.k!.value === "hq")
      raw.hq.set(value, (raw.hq.get(value) ?? new Set()).add(row.x?.value ?? ""));
    if (row.k!.value === "industry") raw.industries.add(value);
    if (row.k!.value === "logo") raw.logos.add(value);
    if (row.k!.value === "founder") {
      const key = row.z?.value ?? value;
      const person = raw.founders.get(key) ?? {
        name: value,
        linkedin: new Set<string>(),
        x: new Set<string>(),
      };
      if (row.x) person.linkedin.add(row.x.value);
      if (row.y) person.x.add(row.y.value);
      raw.founders.set(key, person);
    }
  }
  const out = new Map<string, Omit<WikidataMatch, "item">>();
  for (const [id, raw] of items) {
    const about: CompanyAbout = {};
    // "company" alone says nothing.
    if (raw.summary.split(" ").length >= 2 && raw.summary.length <= 160)
      about.summary = sentence(raw.summary);
    const year = raw.years.size === 1 ? [...raw.years][0]! : 0;
    if (year >= 1600) about.founded = year;
    if (raw.hq.size === 1) {
      const [city, countries] = [...raw.hq][0]!;
      const country = countries.size === 1 ? [...countries][0]! : "";
      if (isCity(city)) about.hq = country && country !== city ? `${city}, ${country}` : city;
    }
    if (raw.industries.size > 0)
      about.industry = sentence([...raw.industries].sort().slice(0, 2).join(", "));
    const founders = [...raw.founders.values()].flatMap(({ name, linkedin, x }): Founder[] => {
      if (!personName(name) && !/^\p{L}[\p{L}.'’ -]{3,49}$/u.test(name)) return [];
      const link =
        linkedin.size === 1
          ? `https://www.linkedin.com/in/${[...linkedin][0]}`
          : linkedin.size === 0 && x.size === 1
            ? `https://x.com/${[...x][0]}`
            : "";
      const profile = link ? profileUrl(link) : null;
      return [{ name, role: "Founder", ...(profile ? { profile } : {}) }];
    });
    const logo = [...raw.logos].sort().map(commonsPicture).find(Boolean);
    out.set(id, { about, founders, ...(logo ? { logo } : {}) });
  }
  return out;
}

// slug -> the item that is this company, by its website and name.
export const itemsAt = async (wanted: readonly Wanted[], ask: Ask) =>
  wanted.length > 0 ? matchItems(wanted, await ask(itemsQuery(wanted))) : new Map<string, string>();

// slug -> item, with what Wikidata says of it.
export async function factsOf(
  matched: ReadonlyMap<string, string>,
  ask: Ask,
): Promise<Map<string, WikidataMatch>> {
  const items = [...new Set(matched.values())];
  const facts = new Map<string, Omit<WikidataMatch, "item">>();
  for (let at = 0; at < items.length; at += FACT_ITEMS)
    for (const [item, said] of readFacts(await ask(factsQuery(items.slice(at, at + FACT_ITEMS)))))
      facts.set(item, said);
  return new Map(
    [...matched].map(([slug, item]) => [
      slug,
      { item, ...(facts.get(item) ?? { about: {}, founders: [] }) },
    ]),
  );
}

export const askWikidata = async (wanted: readonly Wanted[], ask: Ask) =>
  factsOf(await itemsAt(wanted, ask), ask);
