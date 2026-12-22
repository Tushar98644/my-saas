import { createReadStream } from "node:fs";
import { createGunzip } from "node:zlib";
import { COUNTRY_CODES, countryName } from "@/features/eligibility/lib/places";
import { citiesNamed, cityKey } from "@/features/jobs/lib/geo/cities";
import { domainFits, registrable } from "./domain";
import { compact, coreName } from "./names";
import type { CompanyAbout, FactsRecord, Founder } from "./types";
import {
  factsOf,
  itemsAt,
  matchNamed,
  namedQuery,
  sentence,
  type Ask,
  type Named,
  type WikidataMatch,
} from "./wikidata";

// The first pass (docs/job-files.md "Company details"): facts for every company at once, from open data that covers
// thousands in one question or file, before the refresh reads websites one by one. It fills what the company's own
// pages left open.

// People Data Labs' free company file (CC BY 4.0), the copy company-details.yml downloads.
const PDL = "People Data Labs 2025-07-28";
const WRITTEN = "written from founded and hq";
const WIKIDATA_BATCH = 1_000;
// Shorter names ("Alloy", "Armada") are often somebody else's.
const OWN_NAME = 8;

// country: where most of its jobs are.
export type Known = { slug: string; name: string; country?: string };
export type Found = { item: string; about: CompanyAbout; founders?: readonly Founder[] };

// The company's own pages, then Wikidata, then the company file, then our own sentence.
export const rank = (source: string): number =>
  source === WRITTEN ? 3 : source === PDL ? 2 : /^Q\d+$/.test(source) ? 1 : 0;

// Puts what a source says into a record, except where a more trusted source has spoken.
export function fill(record: FactsRecord, { item, about, founders = [] }: Found): void {
  for (const [field, value] of Object.entries(about)) {
    if (rank(record.sources[field] ?? WRITTEN) < rank(item)) continue;
    Object.assign(record.about, { [field]: value });
    record.sources[field] = item;
  }
  for (const founder of founders) {
    const before = record.founders.find(({ name }) => compact(name) === compact(founder.name));
    if (before) {
      if (!before.profile && founder.profile) before.profile = founder.profile;
      continue;
    }
    record.founders.push({ ...founder });
    record.sources[`founder:${founder.name}`] = item;
  }
}

export function writeSummary(name: string, { about, sources }: FactsRecord): void {
  if (!about.founded || !about.hq || rank(sources.summary ?? WRITTEN) < 3) return;
  about.summary = `${name} was founded in ${about.founded} and is based in ${about.hq}.`;
  sources.summary = WRITTEN;
}

const nameKey = (name: string) => compact(coreName(name));

export type PdlRow = {
  name: string;
  website: string | null;
  founded: number | null;
  size: string | null;
  industry: string | null;
  locality: string | null;
  country: string | null;
};
export type PdlRows = Map<string, PdlRow[]>;

// The file's rows that carry one of our companies' names, by name.
export async function readPdl(file: string, companies: readonly Known[]): Promise<PdlRows> {
  const rows: PdlRows = new Map(companies.map(({ name }) => [nameKey(name), []]));
  const text = new TextDecoder();
  let rest = "";
  for await (const chunk of createReadStream(file).pipe(createGunzip())) {
    const lines = (rest + text.decode(chunk as Uint8Array, { stream: true })).split("\n");
    rest = lines.pop()!;
    for (const line of lines) {
      const row = JSON.parse(line) as PdlRow;
      if (row.name) rows.get(nameKey(row.name))?.push(row);
    }
  }
  return rows;
}

const COUNTRIES = new Map([
  ...COUNTRY_CODES.map((code) => [compact(countryName(code)), code] as const),
  ["turkey", "TR"],
  ["china", "CN"],
  ["myanmar", "MM"],
]);
const countryOf = (row: PdlRow) => COUNTRIES.get(compact(row.country ?? ""));
const domainOf = ({ website }: PdlRow) => registrable((website ?? "").split("/")[0]!);

// The row that is this company. With its website known: that website and the name. Without: a long enough name that
// one row alone has, in the country of its jobs.
export function matchPdl(company: Known, domain: string | undefined, rows: PdlRows): PdlRow | null {
  const same = rows.get(nameKey(company.name)) ?? [];
  const own = same.filter((row) => {
    const site = domainOf(row);
    if (domain || !site) return domain !== undefined && site === domain;
    return (
      same.length === 1 &&
      nameKey(company.name).length >= OWN_NAME &&
      company.country !== undefined &&
      countryOf(row) === company.country
    );
  });
  return own.length === 1 ? own[0]! : null;
}

export function pdlFacts(company: Known, row: PdlRow, now: number): Found {
  // Its head office is often a branch's when it is not in the country of most jobs (1 in 10 wrong, else 1 in 75).
  const city = citiesNamed(cityKey(row.locality ?? "")).find(
    (at) => at.country === company.country && at.country === countryOf(row),
  );
  return {
    item: PDL,
    about: {
      website: `https://${domainOf(row)}`,
      ...(row.founded && row.founded >= 1600 && row.founded <= new Date(now).getUTCFullYear()
        ? { founded: row.founded }
        : {}),
      ...(city ? { hq: `${city.name}, ${countryName(city.country)}` } : {}),
      ...(row.industry ? { industry: sentence(row.industry) } : {}),
      ...(row.size ? { size: row.size } : {}),
    },
  };
}

async function inBatches<T>(
  all: readonly T[],
  size: number,
  log: (line: string) => void,
  ask: (batch: readonly T[]) => Promise<void>,
): Promise<void> {
  // Two batches in a row without an answer, each asked for minutes: the mirror is left alone until the next run.
  for (let at = 0, missed = 0; at < all.length && missed < 2; at += size) {
    const said = await ask(all.slice(at, at + size)).then(
      () => ((missed = 0), "answered"),
      (error: Error & { detail?: string }) => {
        missed++;
        return `didn't answer (${error.message}, ${error.detail ?? "no detail"})`;
      },
    );
    log(`first pass: ${Math.min(at + size, all.length)} of ${all.length}, Wikidata ${said}`);
  }
}

export async function firstPass(options: {
  companies: readonly Known[];
  state: Map<string, FactsRecord>;
  ask: Ask;
  pdl: PdlRows;
  now: number;
  log?: (line: string) => void;
}): Promise<void> {
  const { companies, state, ask, pdl, now, log = () => {} } = options;
  const domainOfSlug = (slug: string) => state.get(slug)?.domain;
  const items = new Map<string, string>();
  await inBatches(
    companies.flatMap(({ slug, name }) => {
      const domain = domainOfSlug(slug);
      return domain ? [{ slug, names: [name], domain }] : [];
    }),
    WIKIDATA_BATCH,
    log,
    async (batch) => {
      for (const [slug, item] of await itemsAt(batch, ask)) items.set(slug, item);
    },
  );
  // No website known: by name and country, as in matchPdl. A website that doesn't read like the name is a hint for the
  // refresh, which proves it by its link to the company's hiring page, and until then nothing of it is taken.
  const names = new Map(companies.map(({ slug, name }) => [slug, name]));
  const hinted = (slug: string, domain: string) => {
    const record = state.get(slug) ?? { at: 0, about: {}, founders: [], sources: {} };
    if (domainFits(domain, [names.get(slug)!]) > 0) return false;
    state.set(slug, { ...record, hint: domain });
    return true;
  };
  const sites = new Map<string, string>();
  await inBatches(
    companies.flatMap(({ slug, name, country }): Named[] =>
      country && !domainOfSlug(slug) && nameKey(name).length >= OWN_NAME
        ? [{ slug, name, country }]
        : [],
    ),
    WIKIDATA_BATCH,
    log,
    async (batch) => {
      for (const [slug, { item, domain, alone }] of matchNamed(batch, await ask(namedQuery(batch))))
        if (alone && domain && !hinted(slug, domain)) {
          items.set(slug, item);
          sites.set(slug, domain);
        }
    },
  );
  const wikidata = new Map<string, WikidataMatch>();
  await inBatches([...items], WIKIDATA_BATCH, log, async (batch) => {
    for (const [slug, match] of await factsOf(new Map(batch), ask)) wikidata.set(slug, match);
  });
  for (const company of companies) {
    const { slug, name } = company;
    const record = state.get(slug) ?? { at: 0, about: {}, founders: [], sources: {} };
    const site = sites.get(slug);
    const match = wikidata.get(slug);
    const item: Found | undefined =
      match && site ? { ...match, about: { website: `https://${site}`, ...match.about } } : match;
    const domain = record.domain ?? (match && site);
    const row = matchPdl(company, domain, pdl);
    if (row && !domain && hinted(slug, domainOf(row)!)) continue;
    // The most trusted first. Another source, of founders too, joins this list (by website: record.domain).
    const found = [item, row && pdlFacts(company, row, now)].filter((source) => !!source);
    if (found.length === 0) continue;
    for (const source of found) fill(record, source);
    record.domain ??= registrable(new URL(record.about.website!).hostname) ?? undefined;
    writeSummary(name, record);
    state.set(slug, record);
  }
}
