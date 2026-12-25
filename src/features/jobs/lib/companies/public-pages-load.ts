import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { cache } from "react";
import { liveCompanyPages } from "@/features/jobs/lib/files/company-pages";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import { cityById } from "@/features/jobs/lib/geo/cities";
import { log } from "@/lib/log";
import type { HiringReport } from "./hiring-report";
import { cachedForRun } from "./public-cache";
import type { CompanyEntry, FacetKey, ListedJob, StartupSlice } from "./public-pages";
import { FAMILY_SLUGS, familyBySlug, isSlug, slugify } from "./public-slugs";
import type { RoleFamily } from "../types";

export type Dated<T> = T & { builtAt: number };

export type Facet =
  | { kind: "family"; slug: string; family: RoleFamily; n: number }
  | { kind: "city"; slug: string; city: number; name: string; country: string; n: number }
  | { kind: "remote"; slug: "remote"; n: number }
  | { kind: "yc"; slug: "yc"; n: number };

export { indexable } from "./public-slugs";

type Pages = {
  slices: Record<string, Dated<StartupSlice>>;
  report: Dated<HiringReport>;
  companies: Dated<{ companies: CompanyEntry[] }>;
};
// Read only without job files, so the database's code is not loaded with every page.
const fromDb = async () => (await import("@/db/client")).getDb();

let pagesRead: { version: string; pages: Promise<Pages> } | null = null;
async function filePages(): Promise<Pages> {
  const files = await import("@/features/jobs/lib/files/read");
  const { version } = await files.jobRun();
  if (pagesRead?.version !== version) {
    const pages = files.privateFile("pages.br").then((bytes) => {
      if (!bytes) throw new Error("No pages file in this run (or no R2 read key)");
      return files.readPagesFile<Pages>(bytes);
    });
    pages.catch(() => (pagesRead = null));
    pagesRead = { version, pages };
  }
  return pagesRead.pages;
}

// Companies without a page of their own are linked to the board's view of them.
type Linked = { slug: string; view?: true };
async function toLivePages<T extends { companies: Linked[]; jobs?: ListedJob[] }>(
  data: T,
): Promise<T> {
  const live = await liveCompanyPages();
  if (!live) return data;
  return {
    ...data,
    companies: data.companies.map((company) =>
      live.has(company.slug) ? company : { ...company, view: true as const },
    ),
    ...(data.jobs
      ? {
          jobs: data.jobs.map((job) =>
            live.has(job.companySlug) ? job : { ...job, companySlug: "" },
          ),
        }
      : {}),
  };
}

const dailySlice = cachedForRun(
  "startup-slice",
  async (facet: FacetKey): Promise<Dated<StartupSlice>> => {
    if (jobFilesOn()) {
      const pages = await filePages();
      const slice = pages.slices[JSON.stringify(facet)];
      return toLivePages(slice ?? emptySlice(pages.slices[JSON.stringify({ kind: "all" })]!));
    }
    const { startupSlice } = await import("./public-pages");
    const now = Date.now();
    return { ...(await startupSlice(await fromDb(), facet, now)), builtAt: now };
  },
);

const dailyCompanies = cachedForRun(
  "public-companies",
  async (): Promise<Dated<{ companies: CompanyEntry[] }>> => {
    if (jobFilesOn()) {
      const [{ companies, builtAt }, live] = [
        (await filePages()).companies,
        await liveCompanyPages(),
      ];
      return {
        companies: live ? companies.filter(({ slug }) => live.has(slug)) : companies,
        builtAt,
      };
    }
    const { companyEntries } = await import("./public-pages");
    const now = Date.now();
    return { companies: await companyEntries(await fromDb(), now), builtAt: now };
  },
);

async function safely<T>(event: string, load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch (error) {
    log.warn(event, {}, error);
    return null;
  }
}

// A failed read throws, so it is never the page that is kept.
export function loaded<T>(read: T | null): T {
  if (read === null) throw new Error("public job pages: the read failed");
  return read;
}

// Null only in a build without the live data; a production build stops, so the last full sitemap stays.
export function keptRead<T>(read: T | null): T | null {
  const building = process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD;
  const strict = !building || process.env.VERCEL_ENV === "production";
  return read === null && strict ? loaded(read) : read;
}

export const loadStartupHub = cache(() =>
  safely("jobs.startup_hub_failed", () => dailySlice({ kind: "all" })),
);

// Keyed by its text: each call builds a new FacetKey, and cache() tells objects apart by identity.
const sliceByKey = cache((key: string) =>
  safely("jobs.startup_facet_failed", () => dailySlice(JSON.parse(key) as FacetKey)),
);

export const loadStartupSlice = (facet: FacetKey) => sliceByKey(JSON.stringify(facet));

const dailyReport = cachedForRun("hiring-report", async (): Promise<Dated<HiringReport>> => {
  if (jobFilesOn()) return toLivePages((await filePages()).report);
  const { hiringReport } = await import("./hiring-report");
  const now = Date.now();
  return { ...(await hiringReport(await fromDb(), now)), builtAt: now };
});

export const loadHiringReport = () => safely("jobs.hiring_report_failed", () => dailyReport());

export const loadCompanies = cache(() => safely("jobs.companies_failed", () => dailyCompanies()));

export function startupFacets(hub: StartupSlice): Facet[] {
  const families: Facet[] = hub.families.map((tally) => ({
    kind: "family",
    slug: FAMILY_SLUGS[tally.key],
    family: tally.key,
    n: tally.n,
  }));
  const taken = new Set<string>([...Object.values(FAMILY_SLUGS), "remote", "yc"]);
  const cities: Facet[] = hub.cities.flatMap((tally) => {
    const city = cityById(tally.key);
    if (!city) return [];
    let slug = slugify(city.ascii || city.name);
    if (!slug || taken.has(slug)) slug = slugify(`${city.ascii || city.name} ${city.country}`);
    if (!slug || taken.has(slug)) return [];
    taken.add(slug);
    return [
      {
        kind: "city",
        slug,
        city: city.id,
        name: city.name,
        country: city.country,
        n: tally.n,
      } as const,
    ];
  });
  return [
    ...families,
    { kind: "remote", slug: "remote", n: hub.remote },
    { kind: "yc", slug: "yc", n: hub.yc },
    ...cities,
  ];
}

export async function loadStartupFacets(): Promise<Facet[] | null> {
  const hub = keptRead(await loadStartupHub());
  return hub && startupFacets(hub);
}

export function facetBySlug(hub: StartupSlice | null, slug: string): Facet | null {
  if (!isSlug(slug)) return null;
  const family = familyBySlug(slug);
  const listed = hub ? startupFacets(hub).find((facet) => facet.slug === slug) : undefined;
  if (listed) return listed;
  if (family) return { kind: "family", slug, family, n: 0 };
  if (slug === "remote") return { kind: "remote", slug, n: 0 };
  if (slug === "yc") return { kind: "yc", slug, n: 0 };
  return null;
}

export function facetKey(facet: Facet): FacetKey {
  switch (facet.kind) {
    case "family":
      return { kind: "family", family: facet.family };
    case "city":
      return { kind: "city", city: facet.city };
    default:
      return { kind: facet.kind };
  }
}

export const cityName = (id: number): string | null => cityById(id)?.name ?? null;

const emptySlice = (hub: Dated<StartupSlice>): Dated<StartupSlice> => ({
  ...hub,
  total: 0,
  companyCount: 0,
  remote: 0,
  yc: 0,
  newWeek: 0,
  ycCompanies: 0,
  families: [],
  cities: [],
  companies: [],
  jobs: [],
});
