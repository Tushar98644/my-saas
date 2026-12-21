import type { Db } from "@/db/client";
import { hiringReport } from "@/features/jobs/lib/companies/hiring-report";
import { facetKey, startupFacets } from "@/features/jobs/lib/companies/public-pages-load";
import {
  companyEntries,
  FAMILY_SLUGS,
  startupSlice,
  type FacetKey,
} from "@/features/jobs/lib/companies/public-pages";
import type { RoleFamily } from "@/features/jobs/lib/types";
import type { PagesFile } from "./export";

// The public job pages' data, worked out by the daily export from the job database (public-pages.ts), so in files
// mode no page reads jobs when it renders (public-pages-load.ts reads this file). Private: the lists hold apply links,
// which only the server strips (paywall.ts).
export async function buildPages(
  db: Db,
  now: number,
  repeats: readonly number[] = [],
): Promise<PagesFile> {
  const slices: Record<string, unknown> = {};
  const hub = await startupSlice(db, { kind: "all" }, now, { repeats });
  slices[JSON.stringify({ kind: "all" })] = { ...hub, builtAt: now };
  const keys: FacetKey[] = [
    ...startupFacets(hub).map(facetKey),
    // Every family has a page even with no jobs today (facetBySlug).
    ...(Object.keys(FAMILY_SLUGS) as RoleFamily[]).map((family) => ({
      kind: "family" as const,
      family,
    })),
    { kind: "remote" },
    { kind: "yc" },
  ];
  for (const key of keys) {
    const name = JSON.stringify(key);
    if (!(name in slices))
      slices[name] = { ...(await startupSlice(db, key, now, { repeats })), builtAt: now };
  }
  return {
    builtAt: now,
    slices,
    report: { ...(await hiringReport(db, now)), builtAt: now },
    companies: { companies: await companyEntries(db, now), builtAt: now },
  };
}
