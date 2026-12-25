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

export type Company = { slug: string; name: string; jobs: number; country?: string };
export type Hiring = { source: string; token: string };
type Posting = {
  page: string | null;
  texts: string[];
  token: string;
  hiring?: Hiring;
  ad?: Hiring;
};
export type Fetcher = { page(url: string | URL, request?: PageRequest): Promise<Page> };

// A normal run saves once, at its end.
const SAVE_EVERY = 15_000;
const WORKERS = 12;
const GROUPS = 4;
const GROUP_SIZE = 400;
const WIKIDATA_FAILURES = 3;
// A small firm can share a known one's name: only employers with this many jobs go by name.
const NAMED_JOBS = 20;
const LOOK_AGAIN = 1;
const MAX_MISSES = 3;
// Logo files a run may write: companies' first ones, and others in place of a stored one of this age.
const LOGOS_A_RUN = { fresh: 500, replaced: 100 };
const LOGO_KEPT_MS = 30 * 24 * 60 * 60 * 1_000;
type LeftLogo = { slug: string; since: number };
// Companies with no open job for this long are forgotten, people included.
const FORGET_MS = 60 * 24 * 60 * 60 * 1_000;

type SiteRead = {
  domain: string | null;
  guess?: string;
  home: string | null;
  docs: { url: string; doc: Doc }[];
  logo?: Buffer | null;
  failed: boolean;
};

const temporary = (error: unknown) =>
  error instanceof JobReadError &&
  (error.reason === "timeout" ||
    error.reason === "unreachable" ||
    error.detail === "robots_unread");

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
    return none;
  }
}

// A name alone can be somebody else's: the site must link to this very hiring page.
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
  const byName = rank(before?.sources.website ?? "") > (posting.hiring ? 0 : 1);
  const known = byName ? undefined : before?.domain;
  const hint = byName ? before?.domain : before?.hint;
  const names = nameHints(company.name, posting.token);
  let found = companyDomain([...posting.texts, posting.page ?? "", hiring.html], names);
  const still = known ? domainFits(known, names) : 0;
  if (!found && known && still) found = { domain: known, fit: still };
  if (!found && hiring.domain) found = { domain: hiring.domain, fit: 1 };
  if (!found && posting.page)
    try {
      found = companyDomain([(await jobPage()).body], names);
    } catch (error) {
      if (temporary(error)) return { ...none, failed: true };
    }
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
      return fetcher.page(`https://www.${found.domain}/`).catch(() => {
        throw error;
      });
    });
  } catch (error) {
    return { ...none, domain: found.fit === 2 ? found.domain : null, failed: temporary(error) };
  }
  const domain = registrable(home.url.hostname);
  const doc = parseHtml(home.body);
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
        if (before.sources.founders) sources.founders = before.sources.founders;
      }
    }
  writeSummary(company.name, record);
  return record;
}

export function dueCompanies(
  companies: readonly Company[],
  state: ReadonlyMap<string, FactsRecord>,
  limit: number,
): Company[] {
  const turn = ({ slug }: Company) => {
    const record = state.get(slug);
    return record?.logoLeft ? LOOK_AGAIN : (record?.at ?? 0);
  };
  return [...companies]
    .sort((a, b) => turn(a) - turn(b) || b.jobs - a.jobs || (a.slug < b.slug ? -1 : 1))
    .slice(0, limit);
}

export type RefreshOptions = {
  companies: readonly Company[];
  postingOf(company: Company): Promise<Posting>;
  state: Map<string, FactsRecord>;
  removals: Removals;
  store: FactStore;
  fetcher: Fetcher;
  ask?: Ask;
  limit: number;
  withoutLogo?: boolean;
  logoRoom?: typeof LOGOS_A_RUN;
  deadline?: number;
  now?: () => number;
  log?: (line: string) => void;
};

export async function refreshCompanies(options: RefreshOptions): Promise<{
  done: number;
  removed: number;
  logos: { fresh: number; replaced: number; left: number };
}> {
  const {
    state,
    removals,
    fetcher,
    store,
    now = Date.now,
    deadline = Infinity,
    logoRoom = LOGOS_A_RUN,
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
  const written = { fresh: 0, replaced: 0 };
  const left = { fresh: [] as LeftLogo[], replaced: [] as LeftLogo[] };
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
    // Without Wikidata's answer the rest is kept, and the batch is due again.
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
    const icon = async (company: Company, site: SiteRead) => {
      const before = state.get(company.slug);
      const domain = site.domain ?? before?.domain;
      if (site.logo || before?.logo || !domain) return;
      site.logo = await readKnownIcon(domain, fetcher);
    };
    for (const company of batch) {
      const read = sites.get(company.slug)!.site;
      const match = matches?.get(company.slug);
      const site = match && !read.domain ? { ...read, domain: read.guess! } : read;
      const commons = match?.logo ?? named.get(company.slug)?.logo;
      if (!site.logo && commons)
        site.logo = (await readHiringLogo([commons], fetcher, WORD_RATIO))?.picture;
      await icon(company, site);
      const before = state.get(company.slug);
      const misses = site.failed ? (before?.misses ?? 0) + 1 : 0;
      const record: FactsRecord =
        site.failed && before && misses < MAX_MISSES
          ? { ...before, at: now(), misses }
          : {
              ...recordOf(company, site, match, before, matches !== null, now()),
              ...(matches ? {} : { at: LOOK_AGAIN }),
            };
      delete record.logoLeft;
      const logo = site.logo ? logoVersion(site.logo) : undefined;
      // Another domain's logo stays only when it is this very picture.
      const same = before?.domain === record.domain || before?.logo === logo;
      let kept =
        before?.logo && same ? { logo: before.logo, logoAt: before.logoAt ?? now() } : undefined;
      if (logo && logo !== kept?.logo && (!kept || now() - kept.logoAt >= LOGO_KEPT_MS)) {
        const kind = kept ? "replaced" : "fresh";
        if (written[kind] < logoRoom[kind]) {
          written[kind]++;
          await putLogo(store, company.slug, site.logo!);
          kept = { logo, logoAt: now() };
        } else left[kind].push({ slug: company.slug, since: kept?.logoAt ?? 0 });
      }
      state.set(company.slug, { ...record, ...kept });
      done++;
    }
    applyRemovals(state, removals);
    unsaved += batch.length;
    if (unsaved >= SAVE_EVERY) {
      unsaved = 0;
      saving = saving.then(async () => {
        await writeState(store, state);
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
  // The next run can write no more than its room: the logos kept longest first, the others at their own turn.
  for (const kind of ["fresh", "replaced"] as const)
    for (const { slug } of left[kind].sort((a, b) => a.since - b.since).slice(0, logoRoom[kind]))
      state.get(slug)!.logoLeft = true;
  await writeState(store, state);
  const logos = { ...written, left: left.fresh.length + left.replaced.length };
  return { done, removed: options.companies.length - open.length, logos };
}
