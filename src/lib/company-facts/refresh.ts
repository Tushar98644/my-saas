import { JobReadError } from "@/lib/jobs/errors";
import { companyDomain, domainFits, nameHints, registrable } from "./domain";
import type { Page, PageRequest } from "./fetch";
import {
  hiringLogos,
  hiringPage,
  linksToHiring,
  readHiringLogo,
  statedDomain,
  type HiringLogo,
} from "./hiring-page";
import { parseHtml, type Doc } from "./html";
import { compact, coreName } from "./names";
import { logoVersion, readJobPageLogo, readLogo } from "./logo";
import { aboutPages, careersPage, foundersOn, isCompanySite, siteFacts } from "./site";
import {
  applyRemovals,
  companyRemoved,
  factShard,
  publishLogos,
  putLogo,
  writeState,
  type FactStore,
} from "./store";
import type { CompanyAbout, FactsRecord, Founder, Removals } from "./types";
import {
  askWikidata,
  WIKIDATA_BATCH,
  WIKIDATA_ENDPOINT,
  type Ask,
  type Wanted,
  type WikidataMatch,
} from "./wikidata";

// The company refresh (scripts/company-facts.ts): the companies looked at longest ago first, in batches. The state is
// saved as it goes, so a run that stops carries on where it was.

export type Company = { slug: string; name: string; jobs: number };
// A company's own page on a hiring system (a job source) and its id there.
export type Hiring = { source: string; token: string };
export type Posting = {
  // The job's public page on the company's own hiring page; null for a job from a shared job board.
  page: string | null;
  // What the stored post says, and the company's id on its hiring system.
  texts: string[];
  token: string;
  // Only when that page is this company's: one agency's board can hold another company's jobs.
  hiring?: Hiring;
};
export type Fetcher = { page(url: string | URL, request?: PageRequest): Promise<Page> };

export const SAVE_EVERY = 120;
// Most wait for their turn at the same few hiring systems (fetch.ts: one request a second a host).
const WORKERS = 12;
// The mirror can take many seconds over 40 companies; after this many batches without an answer it is left alone.
const WIKIDATA_TIMEOUT_MS = 45_000;
const WIKIDATA_FAILURES = 3;
// Read without Wikidata: due again after the companies never looked at.
const LOOK_AGAIN = 1;
// Failed reads in a row before a company's last good record is let go.
const MAX_MISSES = 3;
// Companies with no open job for this long are forgotten, people included.
export const FORGET_MS = 60 * 24 * 60 * 60 * 1_000;

type SiteRead = {
  domain: string | null;
  home: string | null;
  docs: { url: string; doc: Doc }[];
  logo?: Buffer | null;
  // The site could not be read this time, which says nothing about what it holds.
  failed: boolean;
};

const temporary = (error: unknown) =>
  error instanceof JobReadError &&
  (error.reason === "timeout" ||
    error.reason === "unreachable" ||
    error.detail === "robots_unread");

// The company's own website, and its logo: a square one on its hiring page, else the website's icon, else a long one
// on its hiring page, else the one its job page gives.
export async function readSite(
  company: Company,
  posting: Posting,
  known: string | undefined,
  fetcher: Fetcher,
): Promise<SiteRead> {
  let asked: Promise<Page> | null = null;
  const jobPage = () => (asked ??= fetcher.page(posting.page!));
  const own = await readHiring(posting.hiring, fetcher);
  const read = await readOwnSite(company, posting, known, own, fetcher, jobPage);
  const logo = own.logo?.square ? own.logo.picture : (read.logo ?? own.logo?.picture);
  const site = logo ? { ...read, logo } : read;
  if (site.logo || !posting.page) return site;
  const page = await jobPage().catch(() => null);
  const named = page && (await readJobPageLogo(page.body, page.url, company.name, fetcher));
  return named ? { ...site, logo: named } : site;
}

type HiringRead = { logo: HiringLogo | null; html: string; domain: string | null };

async function readHiring(hiring: Hiring | undefined, fetcher: Fetcher): Promise<HiringRead> {
  const none: HiringRead = { logo: null, html: "", domain: null };
  const page = hiring && hiringPage(hiring);
  if (!page) return none;
  const ask = () => fetcher.page(page.url, page.picture ? { accept: "image/*" } : {});
  try {
    // These hosts serve thousands of companies and are slow at times: asked once more.
    const { url, body, bytes } = await ask().catch((error: unknown) => {
      if (temporary(error)) return ask();
      throw error;
    });
    if (page.picture)
      return { ...none, logo: bytes ? await readHiringLogo([bytes], fetcher) : null };
    return {
      logo: await readHiringLogo(hiringLogos(hiring.source, body), fetcher),
      html: body,
      domain: statedDomain(hiring.source, body, url),
    };
  } catch {
    // An extra: the site and the job page are still read.
    return none;
  }
}

// The company's name with .com, only when that site links to this very hiring page, at home or on its careers page:
// a name alone can be somebody else's.
async function guessedDomain(
  company: Company,
  hiring: Hiring,
  fetcher: Fetcher,
): Promise<string | null> {
  for (const label of new Set([compact(coreName(company.name)), compact(company.name)])) {
    if (!/^[a-z0-9]{4,40}$/.test(label)) continue;
    try {
      const home = await fetcher.page(`https://${label}.com/`);
      if (registrable(home.url.hostname) !== `${label}.com`) continue;
      if (linksToHiring(home.body, hiring)) return `${label}.com`;
      const careers = careersPage(parseHtml(home.body), home.url);
      if (careers && linksToHiring((await fetcher.page(careers)).body, hiring))
        return `${label}.com`;
    } catch {
      // No such site, or it refuses bots: nothing is known.
    }
  }
  return null;
}

async function readOwnSite(
  company: Company,
  posting: Posting,
  known: string | undefined,
  hiring: HiringRead,
  fetcher: Fetcher,
  jobPage: () => Promise<Page>,
): Promise<SiteRead> {
  const none: SiteRead = { domain: null, home: null, docs: [], failed: false };
  const names = nameHints(company.name, posting.token);
  let found = companyDomain([...posting.texts, posting.page ?? "", hiring.html], names);
  const still = known ? domainFits(known, names) : 0;
  if (!found && known && still) found = { domain: known, fit: still };
  // The website the company gave its hiring system need not read like its name: its home page must give the name.
  if (!found && hiring.domain) found = { domain: hiring.domain, fit: 1 };
  if (!found && posting.page)
    try {
      found = companyDomain([(await jobPage()).body], names);
    } catch (error) {
      if (temporary(error)) return { ...none, failed: true };
    }
  if (!found && posting.hiring) {
    const domain = await guessedDomain(company, posting.hiring, fetcher);
    if (domain) found = { domain, fit: 2 };
  }
  if (!found) return none;
  let home: Page;
  try {
    home = await fetcher.page(`https://${found.domain}/`).catch((error: unknown) => {
      if (!temporary(error)) throw error;
      // Some sites answer only with the www; when that fails too, the first reason stands.
      return fetcher.page(`https://www.${found.domain}/`).catch(() => {
        throw error;
      });
    });
  } catch (error) {
    // A site that refuses bots: its address stands only when it is exactly the company's name.
    return { ...none, domain: found.fit === 2 ? found.domain : null, failed: temporary(error) };
  }
  const domain = registrable(home.url.hostname);
  const doc = parseHtml(home.body);
  // Moved to another name (sold, renamed), parked or someone else's: not this company's site.
  if (
    !domain ||
    (domain !== found.domain && domainFits(domain, names) === 0) ||
    !isCompanySite(doc, company.name)
  )
    return none;
  const docs = [{ url: home.url.href, doc }];
  let failed = false;
  for (const url of aboutPages(doc, home.url))
    try {
      const page = await fetcher.page(url);
      if (registrable(page.url.hostname) === domain)
        docs.push({ url: page.url.href, doc: parseHtml(page.body) });
    } catch (error) {
      failed ||= temporary(error);
    }
  const logo = await readLogo(home.body, home.url, fetcher);
  return { domain, home: home.url.hostname, docs, logo, failed };
}

function writtenSummary(name: string, about: CompanyAbout): string | undefined {
  const parts = [
    about.founded ? `was founded in ${about.founded}` : "",
    about.hq ? `is based in ${about.hq}` : "",
  ].filter(Boolean);
  return parts.length === 2 ? `${name} ${parts.join(" and ")}.` : undefined;
}

export function recordOf(
  company: Company,
  site: SiteRead,
  wikidata: WikidataMatch | undefined,
  now: number,
): FactsRecord {
  const sources: Record<string, string> = {};
  const about: CompanyAbout = {};
  const founders = new Map<string, Founder>();
  const own = siteFacts(site.docs, company.name, now);
  const ownPage = site.docs[0]?.url ?? "";
  if (site.domain) {
    about.website = `https://${site.home ?? site.domain}`;
    sources.website = ownPage || "job post";
  }
  for (const key of ["founded", "hq"] as const) {
    const fromSite = own[key];
    const value = fromSite?.value ?? wikidata?.about[key];
    if (value === undefined) continue;
    Object.assign(about, { [key]: value });
    sources[key] = fromSite?.url ?? wikidata!.item;
  }
  for (const key of ["summary", "industry"] as const) {
    const value = wikidata?.about[key];
    if (!value) continue;
    about[key] = value;
    sources[key] = wikidata!.item;
  }
  if (!about.summary) {
    const summary = writtenSummary(company.name, about);
    if (summary) {
      about.summary = summary;
      sources.summary = "written from founded and hq";
    }
  }
  // The home page often quotes other companies' founders: only the pages about the company name people, except in
  // the home page's structured data.
  for (const [at, { url, doc }] of site.docs.entries())
    for (const founder of foundersOn(at === 0 ? { ...doc, texts: [] } : doc, company.name)) {
      const before = founders.get(compact(founder.name));
      // A fuller role or a link from a second page completes the first.
      founders.set(compact(founder.name), {
        name: before?.name ?? founder.name,
        role: before && before.role.length >= founder.role.length ? before.role : founder.role,
        ...((before?.profile ?? founder.profile)
          ? { profile: before?.profile ?? founder.profile }
          : {}),
      });
      sources[`founder:${before?.name ?? founder.name}`] ??= url;
    }
  for (const founder of wikidata?.founders ?? []) {
    const before = founders.get(compact(founder.name));
    if (!before) sources[`founder:${founder.name}`] = wikidata!.item;
    founders.set(
      compact(founder.name),
      before
        ? { ...before, ...(before.profile || !founder.profile ? {} : { profile: founder.profile }) }
        : founder,
    );
  }
  return {
    at: now,
    ...(site.domain ? { domain: site.domain } : {}),
    about,
    founders: [...founders.values()],
    sources,
  };
}

export const wikidataAsk =
  (fetcher: Fetcher): Ask =>
  async (query) =>
    JSON.parse(
      (
        await fetcher.page(WIKIDATA_ENDPOINT, {
          accept: "application/sparql-results+json",
          post: { type: "application/sparql-query", body: query },
          timeoutMs: WIKIDATA_TIMEOUT_MS,
        })
      ).body,
    );

// Never looked at first (most open jobs first), then the oldest.
export function dueCompanies(
  companies: readonly Company[],
  state: ReadonlyMap<string, FactsRecord>,
  limit: number,
): Company[] {
  return [...companies]
    .sort(
      (a, b) =>
        (state.get(a.slug)?.at ?? 0) - (state.get(b.slug)?.at ?? 0) ||
        b.jobs - a.jobs ||
        (a.slug < b.slug ? -1 : 1),
    )
    .slice(0, limit);
}

export type RefreshOptions = {
  companies: readonly Company[];
  postingOf(company: Company): Promise<Posting>;
  state: Map<string, FactsRecord>;
  removals: Removals;
  store: FactStore;
  fetcher: Fetcher;
  limit: number;
  deadline?: number;
  now?: () => number;
  log?: (line: string) => void;
};

export async function refreshCompanies(
  options: RefreshOptions,
): Promise<{ done: number; removed: number }> {
  const {
    state,
    removals,
    fetcher,
    store,
    now = Date.now,
    deadline = Infinity,
    log = () => {},
  } = options;
  applyRemovals(state, removals);
  const listed = new Set(options.companies.map((company) => company.slug));
  for (const [slug, record] of state)
    if (!listed.has(slug) && now() - record.at > FORGET_MS) state.delete(slug);
  const open = options.companies.filter((company) => !companyRemoved(removals, company.slug));
  const due = dueCompanies(open, state, options.limit);
  const ask = wikidataAsk(fetcher);
  let dirty = new Set<number>();
  let done = 0;
  let unsaved = 0;
  let unanswered = 0;
  for (let at = 0; at < due.length && now() < deadline; at += WIKIDATA_BATCH) {
    const batch = due.slice(at, at + WIKIDATA_BATCH);
    const sites = new Map<string, { site: SiteRead; token: string }>();
    const queue = [...batch];
    await Promise.all(
      Array.from({ length: WORKERS }, async () => {
        for (let company = queue.shift(); company; company = queue.shift()) {
          const posting = await options.postingOf(company);
          const site = await readSite(company, posting, state.get(company.slug)?.domain, fetcher);
          sites.set(company.slug, { site, token: posting.token });
        }
      }),
    );
    const wanted: Wanted[] = batch.flatMap((company) => {
      const { site } = sites.get(company.slug)!;
      return site.domain
        ? [
            {
              slug: company.slug,
              names: [company.name],
              domain: site.domain,
              ...(site.home ? { home: site.home } : {}),
            },
          ]
        : [];
    });
    // Wikidata is an extra. Without its answer the logos and what the sites say are kept, and the batch is due again.
    const matches =
      unanswered < WIKIDATA_FAILURES
        ? await askWikidata(wanted, ask).catch((error: unknown) => {
            unanswered++;
            log(`company facts: Wikidata didn't answer (${String(error)})`);
            return null;
          })
        : null;
    if (matches) unanswered = 0;
    for (const company of batch) {
      const { site } = sites.get(company.slug)!;
      const before = state.get(company.slug);
      const misses = site.failed ? (before?.misses ?? 0) + 1 : 0;
      const next =
        site.failed && before && misses < MAX_MISSES
          ? { ...before, at: now(), misses }
          : matches
            ? recordOf(company, site, matches.get(company.slug), now())
            : { ...(before ?? recordOf(company, site, undefined, now())), at: LOOK_AGAIN };
      // A site read whose icon didn't answer this time keeps the logo it had.
      const logo = site.logo ? logoVersion(site.logo) : undefined;
      if (logo && logo !== before?.logo) await putLogo(store, company.slug, site.logo!);
      const kept = logo ?? (before && before.domain === next.domain ? before.logo : undefined);
      state.set(company.slug, kept ? { ...next, logo: kept } : next);
      dirty.add(factShard(company.slug));
      done++;
    }
    applyRemovals(state, removals);
    unsaved += batch.length;
    if (unsaved >= SAVE_EVERY) {
      await writeState(store, state, dirty);
      await publishLogos(store, state);
      dirty = new Set();
      unsaved = 0;
    }
    log(`company facts: ${done} of ${due.length}`);
  }
  // Every shard: a removal may have changed one that no company of this run is in.
  await writeState(store, state);
  return { done, removed: options.companies.length - open.length };
}
