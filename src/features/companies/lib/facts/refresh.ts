import { JobReadError } from "@/features/jobs/lib/posting/errors";
import { fill, rank, writeSummary } from "./bulk";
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
import { logoVersion, readJobPageLogo, readKnownIcon, readLogo, WORD_RATIO } from "./logo";
import { aboutPages, careersPage, isCompanySite, siteFacts, siteFounders } from "./site";
import {
  applyRemovals,
  companyRemoved,
  factShard,
  publishLogos,
  putLogo,
  writeState,
  type FactStore,
} from "./store";
import type { FactsRecord, Removals } from "./types";
import {
  askWikidata,
  matchNamed,
  namedQuery,
  wikidataAsk,
  type Ask,
  type Named,
  type NamedMatch,
  type Wanted,
  type WikidataMatch,
} from "./wikidata";

// The company refresh (scripts/jobs/company-facts.ts): the companies looked at longest ago first, in batches. The state is
// saved as it goes, so a run that stops carries on where it was.

// country: where most of its jobs are (ISO code), to tell it from a namesake abroad.
export type Company = { slug: string; name: string; jobs: number; country?: string };
// A company's own page on a hiring system (a job source) and its id there.
export type Hiring = { source: string; token: string };
type Posting = {
  // The job's public page on the company's own hiring page; null for a job from a shared job board.
  page: string | null;
  // What the stored post says, and the company's id on its hiring system.
  texts: string[];
  token: string;
  // Only when that page is this company's: one agency's board can hold another company's jobs.
  hiring?: Hiring;
  // For a job from a shared board that gives the employer's logo: that board and the job's id there.
  ad?: Hiring;
};
export type Fetcher = { page(url: string | URL, request?: PageRequest): Promise<Page> };

// Each save writes every state file (64). A normal run (12,000 companies) saves once, at its end, to stay under 200 writes.
const SAVE_EVERY = 15_000;
// Most wait for their turn at the same few hiring systems (fetch.ts: one request a second a host).
const WORKERS = 12;
// Groups read side by side: a slow site holds up only its own group. Each website still waits its turn. A group is one
// question to Wikidata, whose mirror needs about as long for 400 companies as for 40.
const GROUPS = 4;
const GROUP_SIZE = 400;
// After this many batches without an answer the mirror is left alone.
const WIKIDATA_FAILURES = 3;
// A small firm can share its name with a known one: only an employer with this many open jobs is looked up by name.
const NAMED_JOBS = 20;
// Read without Wikidata: due again after the companies never looked at.
const LOOK_AGAIN = 1;
// Failed reads in a row before a company's last good record is let go.
const MAX_MISSES = 3;
// Companies with no open job for this long are forgotten, people included.
const FORGET_MS = 60 * 24 * 60 * 60 * 1_000;

type SiteRead = {
  domain: string | null;
  // The name with .com, when nothing on the web we may read says whose it is: Wikidata may.
  guess?: string;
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
async function readSite(
  company: Company,
  posting: Posting,
  before: FactsRecord | undefined,
  fetcher: Fetcher,
): Promise<SiteRead> {
  let asked: Promise<Page> | null = null;
  const jobPage = () => (asked ??= fetcher.page(posting.page!));
  const own = await readHiring(posting.hiring ?? posting.ad, fetcher);
  const read = await readOwnSite(company, posting, before, own, fetcher, jobPage);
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
  const ask = () => {
    const accept = page.picture ? "image/*" : page.accept;
    return fetcher.page(page.url, accept ? { accept } : {});
  };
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

// The website the first pass found by name (hint), or the company's name with .com, only when that site links to this
// very hiring page, at home or on its careers page: a name alone can be somebody else's. unread: a site is there but refuses bots, so it said neither yes nor no.
async function guessedDomain(
  company: Company,
  hiring: Hiring,
  hint: string | undefined,
  fetcher: Fetcher,
): Promise<{ domain: string | null; unread: boolean }> {
  let unread = false;
  const labels = [compact(coreName(company.name)), compact(company.name)];
  const own = labels
    .filter((label) => /^[a-z0-9]{4,40}$/.test(label))
    .map((label) => `${label}.com`);
  for (const domain of new Set([...(hint ? [hint] : []), ...own])) {
    try {
      const home = await fetcher.page(`https://${domain}/`);
      if (registrable(home.url.hostname) !== domain) continue;
      if (linksToHiring(home.body, hiring)) return { domain, unread };
      const careers = careersPage(parseHtml(home.body), home.url);
      if (careers && linksToHiring((await fetcher.page(careers)).body, hiring))
        return { domain, unread };
    } catch (error) {
      unread ||= error instanceof JobReadError && error.reason === "blocked";
    }
  }
  return { domain: null, unread };
}

async function readOwnSite(
  company: Company,
  posting: Posting,
  before: FactsRecord | undefined,
  hiring: HiringRead,
  fetcher: Fetcher,
  jobPage: () => Promise<Page>,
): Promise<SiteRead> {
  const none: SiteRead = { domain: null, home: null, docs: [], failed: false };
  // A website found by name only is a hint until it links to the company's hiring page. With no such page, only
  // Wikidata's is taken as it is.
  const byName = rank(before?.sources.website ?? "") > (posting.hiring ? 0 : 1);
  const known = byName ? undefined : before?.domain;
  const hint = byName ? before?.domain : before?.hint;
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
  // A job from a shared board has no hiring page to check a site against: only Wikidata can tell.
  let unread = !posting.hiring;
  if (!found && posting.hiring) {
    const guessed = await guessedDomain(company, posting.hiring, hint, fetcher);
    if (guessed.domain) found = { domain: guessed.domain, fit: 2 };
    unread = guessed.unread;
  }
  if (!found) {
    const label = compact(coreName(company.name));
    return unread && /^[a-z0-9]{3,40}$/.test(label) ? { ...none, guess: `${label}.com` } : none;
  }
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

function recordOf(
  company: Company,
  site: SiteRead,
  wikidata: WikidataMatch | undefined,
  before: FactsRecord | undefined,
  answered: boolean,
  now: number,
): FactsRecord {
  const record: FactsRecord = {
    at: now,
    ...(site.domain ? { domain: site.domain } : {}),
    about: {},
    founders: [],
    sources: {},
  };
  const { about, sources } = record;
  const own = siteFacts(site.docs, company.name, now);
  if (site.domain) {
    about.website = `https://${site.home ?? site.domain}`;
    sources.website = site.docs[0]?.url ?? (site.guess ? wikidata!.item : "job post");
  }
  for (const key of ["founded", "hq"] as const) {
    const fact = own[key];
    if (!fact) continue;
    Object.assign(about, { [key]: fact.value });
    sources[key] = fact.url;
  }
  for (const { url, ...founder } of siteFounders(site.docs, company.name))
    fill(record, { item: url, about: {}, founders: [founder] });
  if (wikidata) fill(record, wikidata);
  // What the first pass found before is kept, unless the website turned out to be another. Where Wikidata was asked
  // again just now, its new answer replaces the old one.
  if (before && (!site.domain || site.domain === before.domain))
    for (const [field, item] of Object.entries(before.sources)) {
      if (rank(item) !== 2 && (rank(item) !== 1 || (answered && (site.domain ?? site.guess))))
        continue;
      const value = before.about[field as keyof FactsRecord["about"]];
      fill(record, {
        item,
        about: value === undefined ? {} : { [field]: value },
        founders: before.founders.filter(({ name }) => `founder:${name}` === field),
      });
      if (field === "website") {
        record.domain ??= before.domain;
        // The founders pass has read this website: it needn't again.
        if (before.sources.founders) sources.founders = before.sources.founders;
      }
    }
  writeSummary(company.name, record);
  return record;
}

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
  // Asks Wikidata's mirror; the first pass's, so the two keep one pace.
  ask?: Ask;
  limit: number;
  // Look only at companies without a logo.
  withoutLogo?: boolean;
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
  const open = options.companies.filter(
    (company) =>
      !companyRemoved(removals, company.slug) &&
      !(options.withoutLogo && state.get(company.slug)?.logo),
  );
  const due = dueCompanies(open, state, options.limit);
  const ask = options.ask ?? wikidataAsk(fetcher);
  let dirty = new Set<number>();
  let done = 0;
  let unsaved = 0;
  let unanswered = 0;
  let next = 0;
  let saving = Promise.resolve();
  let asking: Promise<unknown> = Promise.resolve();
  const group = async (asked: readonly Company[]) => {
    const sites = new Map<string, { site: SiteRead; token: string }>();
    const queue = [...asked];
    await Promise.all(
      Array.from({ length: WORKERS }, async () => {
        for (let company = queue.shift(); company; company = queue.shift()) {
          // One company whose jobs can't be read now is left for the next run; the others go on.
          try {
            const posting = await options.postingOf(company);
            const site = await readSite(company, posting, state.get(company.slug), fetcher);
            sites.set(company.slug, { site, token: posting.token });
          } catch (error) {
            log(`company facts: ${company.slug} skipped (${String(error)})`);
          }
        }
      }),
    );
    const batch = asked.filter((company) => sites.has(company.slug));
    const wanted: Wanted[] = batch.flatMap((company) => {
      const { site } = sites.get(company.slug)!;
      const domain = site.domain ?? site.guess;
      return domain
        ? [
            {
              slug: company.slug,
              names: [company.name],
              domain,
              ...(site.home ? { home: site.home } : {}),
            },
          ]
        : [];
    });
    // Wikidata is an extra. Without its answer the logos and what the sites say are kept, and the batch is due again.
    // One question at a time, whatever the groups do.
    const answer = asking.then(async () => {
      if (unanswered >= WIKIDATA_FAILURES) return null;
      try {
        const matches = await askWikidata(wanted, ask);
        unanswered = 0;
        return matches;
      } catch (error) {
        unanswered++;
        log(`company facts: Wikidata didn't answer (${String(error)})`);
        return null;
      }
    });
    asking = answer;
    const matches = await answer;
    // No hiring page and no website: a big public employer still has one entry under its exact name.
    const unknown = batch.flatMap((company): Named[] => {
      const { site } = sites.get(company.slug)!;
      return matches &&
        company.country &&
        !site.logo &&
        !site.domain &&
        !matches.has(company.slug) &&
        company.jobs >= NAMED_JOBS
        ? [{ slug: company.slug, name: company.name, country: company.country }]
        : [];
    });
    let named = new Map<string, NamedMatch>();
    if (unknown.length > 0) {
      const found = asking.then(() =>
        ask(namedQuery(unknown)).then(
          (reply) => matchNamed(unknown, reply),
          () => new Map<string, NamedMatch>(),
        ),
      );
      asking = found;
      named = await found;
    }
    // Last, the icon of a website whose own couldn't be read.
    const icon = async (company: Company, site: SiteRead) => {
      const before = state.get(company.slug);
      const domain = site.domain ?? before?.domain;
      if (site.logo || before?.logo || !domain) return;
      site.logo = await readKnownIcon(domain, fetcher);
    };
    for (const company of batch) {
      const read = sites.get(company.slug)!.site;
      const match = matches?.get(company.slug);
      // Wikidata gives this name and this website to one organization: the guess was right.
      const site = match && !read.domain ? { ...read, domain: read.guess! } : read;
      const commons = match?.logo ?? named.get(company.slug)?.logo;
      if (!site.logo && commons)
        site.logo = (await readHiringLogo([commons], fetcher, WORD_RATIO))?.picture;
      await icon(company, site);
      const before = state.get(company.slug);
      const misses = site.failed ? (before?.misses ?? 0) + 1 : 0;
      const record =
        site.failed && before && misses < MAX_MISSES
          ? { ...before, at: now(), misses }
          : {
              ...recordOf(company, site, match, before, matches !== null, now()),
              ...(matches ? {} : { at: LOOK_AGAIN }),
            };
      // A site read whose icon didn't answer this time keeps the logo it had.
      const logo = site.logo ? logoVersion(site.logo) : undefined;
      if (logo && logo !== before?.logo) await putLogo(store, company.slug, site.logo!);
      const kept = logo ?? (before && before.domain === record.domain ? before.logo : undefined);
      state.set(company.slug, kept ? { ...record, logo: kept } : record);
      dirty.add(factShard(company.slug));
      done++;
    }
    applyRemovals(state, removals);
    unsaved += batch.length;
    if (unsaved >= SAVE_EVERY) {
      const shards = dirty;
      dirty = new Set();
      unsaved = 0;
      saving = saving.then(async () => {
        await writeState(store, state, shards);
        await publishLogos(store, state);
      });
    }
    await saving;
    log(`company facts: ${done} of ${due.length}`);
  };
  await Promise.all(
    Array.from({ length: GROUPS }, async () => {
      while (next < due.length && now() < deadline) {
        const at = next;
        next += GROUP_SIZE;
        await group(due.slice(at, at + GROUP_SIZE));
      }
    }),
  );
  // Every shard: a removal may have changed one that no company of this run is in.
  await writeState(store, state);
  return { done, removed: options.companies.length - open.length };
}
