import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { cache } from "react";
import { getDb } from "@/db/client";
import { cityById } from "@/lib/geo/cities";
import { log } from "@/lib/log";
import { hiringReport, type HiringReport } from "./hiring-report";
import { cachedForDay } from "./public-cache";
import {
  companyDetail,
  companyEntries,
  FAMILY_SLUGS,
  familyBySlug,
  isSlug,
  slugify,
  startupSlice,
  type CompanyDetail,
  type CompanyEntry,
  type FacetKey,
  type StartupSlice,
} from "./public-pages";
import type { RoleFamily } from "./types";

export type Dated<T> = T & { builtAt: number };

export type Facet =
  | { kind: "family"; slug: string; family: RoleFamily; n: number }
  | { kind: "city"; slug: string; city: number; name: string; country: string; n: number }
  | { kind: "remote"; slug: "remote"; n: number }
  | { kind: "yc"; slug: "yc"; n: number };

export { indexable } from "./public-pages";

// Each day's reads, dropped with the jobs cache when the ingest finishes (public-cache.ts).
const dailySlice = cachedForDay(
  "startup-slice",
  async (facet: FacetKey): Promise<Dated<StartupSlice>> => {
    const now = Date.now();
    return { ...(await startupSlice(await getDb(), facet, now)), builtAt: now };
  },
);

const dailyCompanies = cachedForDay(
  "public-companies",
  async (): Promise<Dated<{ companies: CompanyEntry[] }>> => {
    const now = Date.now();
    return { companies: await companyEntries(await getDb(), now), builtAt: now };
  },
);

const dailyCompany = cachedForDay(
  "public-company",
  async (entry: Pick<CompanyEntry, "slug" | "boards" | "names">): Promise<CompanyDetail> =>
    companyDetail(await getDb(), entry, Date.now()),
);

async function safely<T>(event: string, load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch (error) {
    log.warn(event, {}, error);
    return null;
  }
}

// For a page kept a day: a failed read throws instead of rendering, so it is never the page that is kept.
export function loaded<T>(read: T | null): T {
  if (read === null) throw new Error("public job pages: the read failed");
  return read;
}

// For a page kept a day that `next build` also renders (the hub, the report, the companies list, their
// sitemaps). A failed read throws at runtime, like loaded(). During the build it gives null instead, so the
// page shows its empty state and the build goes on: a new project with no database yet, or a build before
// its migration, would otherwise fail every deploy. The daily run's jobs cache drop replaces that page.
export function keptRead<T>(read: T | null): T | null {
  return read === null && process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD ? loaded(read) : read;
}

// Each load below is shared by a page and its generateMetadata: one read per request, not two.
export const loadStartupHub = cache(() =>
  safely("jobs.startup_hub_failed", () => dailySlice({ kind: "all" })),
);

// Keyed by its text: each call builds a new FacetKey, and cache() tells objects apart by identity.
const sliceByKey = cache((key: string) =>
  safely("jobs.startup_facet_failed", () => dailySlice(JSON.parse(key) as FacetKey)),
);

export const loadStartupSlice = (facet: FacetKey) => sliceByKey(JSON.stringify(facet));

const dailyReport = cachedForDay("hiring-report", async (): Promise<Dated<HiringReport>> => {
  const now = Date.now();
  return { ...(await hiringReport(await getDb(), now)), builtAt: now };
});

export const loadHiringReport = () => safely("jobs.hiring_report_failed", () => dailyReport());

export const loadCompanies = cache(() => safely("jobs.companies_failed", () => dailyCompanies()));

export const loadCompanyDetail = (entry: CompanyEntry) =>
  safely("jobs.company_failed", () =>
    dailyCompany({ slug: entry.slug, boards: entry.boards, names: entry.names }),
  );

// Every facet the hub's numbers give a page: role families, the top cities, remote and YC.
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
    // Two cities of one name: the one with fewer jobs gets its country after it.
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

// A facet page's address: a role family always, else what today's hub lists; null for anything else.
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

export function companyBySlug(
  companies: readonly CompanyEntry[] | undefined,
  slug: string,
): CompanyEntry | null {
  if (!companies || !isSlug(slug)) return null;
  return companies.find((company) => company.slug === slug) ?? null;
}

export const cityName = (id: number): string | null => cityById(id)?.name ?? null;
