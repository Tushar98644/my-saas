import path from "node:path";
import type { Db } from "@/db/client";
import { COUNTRY_CODES } from "@/features/eligibility/lib/places";
import { SEO_PATHS, visaSponsorPath } from "@/content/paths";
import { jobsOfRows, type BoardJob } from "@/features/board/lib/board";
import { parseBoardQuery } from "@/features/board/lib/query";
import { listBoard, type Prepared } from "@/features/board/lib/search";
import { decodeJson, encodeJson } from "@/features/jobs/lib/companies/company-page-files";
import { companySlug, type ListedJob } from "@/features/jobs/lib/companies/public-pages";
import { companyKey, sponsorRegions, VISA_MARK } from "@/features/jobs/lib/facts/visa";
import { VISA_REGISTER_NAMES } from "@/features/jobs/lib/match/visa-matches";
import { FACTS_SHIFT } from "@/features/jobs/lib/store/packs";
import type { JobSourceId } from "@/features/jobs/lib/types";
import type { LeanAssets } from "@/lean/assets";
import {
  couldBeSponsored,
  renderSponsor,
  renderSponsorHub,
  sponsorSaid,
  type Sponsor,
  type SponsorCountry,
} from "@/lean/pages/visa-sponsors";
import { LIVE_SCRIPT } from "@/lean/paths";
import { filesOnCdn, keepEmails } from "@/lean/served";
import { sheetInside } from "@/lean/sheet";
import { SITEMAP_CACHE, urlsetXml } from "@/lib/seo/job-sitemaps";
import { absoluteUrl } from "@/lib/seo/urls";
import { daysFrom, hashOf, movedPage } from "./company-html";
import type { JobRun } from "./read";
import type { FileSink } from "./sink";

export const SPONSOR_PREFIX = "pages/visa-sponsors";
export const SPONSORS_MANIFEST = "visa-sponsors/manifest.br";
const CACHE = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400";
export const JOBS_FOR_A_SPONSOR = 5;
const NEWEST = 12;
// A new page is written at once, a changed one when its page is this many days old.
const REST_DAYS = 7;

type Written = [hash: string, day: string, said: string];
type Manifest = { pages: Record<string, Written | "moved"> };

const siteOf = (token: string) => token.toLowerCase().replace(/(?:\.wd\d+)?(?:\/.*)?$/, "");
const plainly = (name: string) => name.replace(/,?\s+(?:Inc|LLC|Ltd|Limited|GmbH|LLP)\.?$/i, "");

const asListed = (job: BoardJob, source: JobSourceId): ListedJob => ({
  id: job.id,
  title: job.title,
  company: job.company,
  companySlug: "",
  location: [job.place, job.workplace === "hybrid" ? "Hybrid" : ""].filter(Boolean).join(" · "),
  remote: job.workplace === "remote",
  postedAt: Date.parse(job.postedAt),
  url: "",
  source,
  yc: null,
});

// Only the company's own career site counts: another employer may go by the same name.
export async function sponsorsHiring(
  run: Pick<JobRun, "boards"> & { meta: Pick<JobRun["meta"], "visa" | "registers"> },
  prep: Prepared,
  now: number,
): Promise<{ sponsors: Sponsor[]; unsure: string[] }> {
  const facts = new Map(
    run.meta.visa.map(([key, ukSponsor, h1bYear]) => [key, { ukSponsor, h1bYear }]),
  );
  const petitions = new Map(run.meta.registers?.approvals);
  const { scan } = prep.data;
  const sponsors: Sponsor[] = [];
  const unsure: string[] = [];
  for (const [listedName, names] of Object.entries(VISA_REGISTER_NAMES)) {
    const key = companyKey(listedName);
    const slug = companySlug(listedName);
    const listed = facts.get(key);
    const regions = sponsorRegions(listed ?? null, now);
    const query = parseBoardQuery(new URLSearchParams({ company: slug }));
    if (!listed || regions.length === 0 || !query.ok) continue;

    const sites = new Set<string>();
    const isOwn = (row: number) => {
      const board = run.boards.get(scan.board[row]!);
      if (!board || companyKey(board.company) !== key) return false;
      const site = siteOf(board.token);
      if (names.sites && !names.sites.includes(site)) return false;
      sites.add(site);
      return true;
    };
    const { every = [], folded } = listBoard(prep, {
      query: query.query,
      qRows: null,
      where: null,
      now,
      every: true,
    });
    const rows = every.flatMap((row) => {
      const own = [row, ...(folded.get(row) ?? [])].filter(isOwn);
      return own.slice(0, 1);
    });
    if (!names.sites && sites.size > 1) {
      unsure.push(listedName);
      continue;
    }

    const there = (code: string) =>
      rows.filter((row) => prep.country[row]! >= 0 && COUNTRY_CODES[prep.country[row]!] === code);
    const counted = (of: readonly number[]): SponsorCountry => {
      const marked = (mark: number) =>
        of.filter((row) => ((scan.facts[row]! >> FACTS_SHIFT.visa) & 3) === mark).length;
      return {
        open: of.length,
        offers: marked(VISA_MARK.offers),
        refuses: marked(VISA_MARK.refuses),
        could: of.filter((row) => prep.visa[row] === 1).length,
      };
    };
    const inUs = regions.includes("us") && petitions.has(key) ? there("US") : null;
    const inUk = regions.includes("uk") ? there("GB") : null;
    const open = new Set([...(inUs ?? []), ...(inUk ?? [])]);
    if (open.size < JOBS_FOR_A_SPONSOR) continue;
    const newest = rows.filter((row) => open.has(row) && prep.visa[row] === 1).slice(0, NEWEST);
    const jobs = await jobsOfRows({} as Db, prep, newest, new Map(), now);
    const source = run.boards.get(scan.board[rows[0]!]!)!.source as JobSourceId;
    sponsors.push({
      slug,
      name: plainly(listedName),
      ...(inUs
        ? {
            us: {
              ...counted(inUs),
              year: listed.h1bYear!,
              petitions: petitions.get(key)!,
              names: names.us ?? [],
            },
          }
        : {}),
      ...(inUk ? { uk: { ...counted(inUk), names: names.uk ?? [] } } : {}),
      jobs: jobs.map((job) => asListed(job, source)),
    });
  }
  return { sponsors, unsure };
}

const readManifest = (bytes: Uint8Array | null): Manifest =>
  bytes ? decodeJson<Manifest>(bytes) : { pages: {} };

export function sponsorLines(
  manifest: Uint8Array | null,
): (slug: string) => { path: string; text: string } | null {
  const { pages } = readManifest(manifest);
  return (slug) => {
    const held = pages[slug];
    return held && held !== "moved" ? { path: visaSponsorPath(slug), text: held[2] } : null;
  };
}

export type SponsorStats = { pages: number; written: number; gone: number; jobs: number };

export async function exportVisaSponsors(
  sink: FileSink,
  {
    sponsors,
    readAt,
    companyPages,
    lists,
    assets: built,
    previous,
    publicDir = path.join(process.cwd(), "public"),
    now = Date.now(),
  }: {
    sponsors: readonly Sponsor[];
    readAt: number;
    companyPages: ReadonlySet<string>;
    lists: ReadonlySet<string>;
    assets: LeanAssets;
    previous: Uint8Array | null;
    publicDir?: string;
    now?: number;
  },
): Promise<SponsorStats> {
  const last = readManifest(previous).pages;
  const had = Object.keys(last).filter((slug) => last[slug] !== "moved");
  // A half-read run would turn good pages into ones that send people away.
  if (sponsors.length === 0 || sponsors.length < had.length / 2)
    throw new Error(
      `${sponsors.length} visa sponsors found, ${had.length} had pages last time; nothing was written.`,
    );
  const assets = { ...built, js: LIVE_SCRIPT };
  const styled = await sheetInside(assets, publicDir);
  const today = new Date(now).toISOString().slice(0, 10);
  const live = new Set(sponsors.map(({ slug }) => slug));
  const gone = Object.keys(last).filter((slug) => !live.has(slug));
  const heldOf = (slug: string) => (last[slug] === "moved" ? undefined : last[slug]);
  const due = ({ slug }: Sponsor) => daysFrom(heldOf(slug)?.[1], today) >= REST_DAYS;
  // Booked as written: a page in place of an older one adds no bytes, one not due is no write.
  await sink.begin(
    sponsors.filter(({ slug }) => !heldOf(slug)).length * 90 * 1024,
    sponsors.filter(due).length + gone.filter((slug) => last[slug] !== "moved").length + 3,
  );

  const pages: Manifest["pages"] = {};
  const stats = { pages: sponsors.length, written: 0, gone: gone.length, jobs: 0 };
  const put = async (file: string, body: string, sitemap = false) => {
    stats.written++;
    await sink.put("public", `${SPONSOR_PREFIX}/${file}`, Buffer.from(body), {
      type: `${sitemap ? "application/xml" : "text/html"}; charset=utf-8`,
      cache: sitemap ? SITEMAP_CACHE : CACHE,
    });
  };
  const finished = (html: string) => keepEmails(filesOnCdn(styled(html)));
  await Promise.all(
    sponsors.map(async (sponsor) => {
      const { slug } = sponsor;
      stats.jobs += couldBeSponsored(sponsor);
      const html = finished(
        await renderSponsor(sponsor, assets, { readAt, now, pages: companyPages, lists }),
      );
      const hash = hashOf(html);
      const kept = heldOf(slug);
      if (kept && (kept[0] === hash || !due(sponsor))) {
        pages[slug] = kept;
        return;
      }
      await put(`${slug}.html`, html);
      pages[slug] = [hash, today, await sponsorSaid(sponsor)];
    }),
  );
  await Promise.all(
    gone.map(async (slug) => {
      pages[slug] = "moved";
      if (last[slug] !== "moved")
        await put(`${slug}.html`, movedPage("en", "Visa sponsors", SEO_PATHS.visaSponsors));
    }),
  );
  await put("index.html", finished(await renderSponsorHub(sponsors, assets, { readAt, lists })));
  const entry = (address: string, lastModified: string) => ({
    url: absoluteUrl(address),
    lastModified,
  });
  await put(
    "sitemap.xml",
    urlsetXml([
      entry(SEO_PATHS.visaSponsors, today),
      ...sponsors.map(({ slug }) => entry(visaSponsorPath(slug), pages[slug]![1]!)),
    ]),
    true,
  );
  // Last, so a run that stops half way writes those pages again.
  await sink.put("private", SPONSORS_MANIFEST, encodeJson({ pages } satisfies Manifest, 5));
  return stats;
}
