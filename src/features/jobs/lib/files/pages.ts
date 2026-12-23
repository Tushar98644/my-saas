import { sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { jobBoards } from "@/db/schema";
import { hiringReport } from "@/features/jobs/lib/companies/hiring-report";
import { facetKey, startupFacets } from "@/features/jobs/lib/companies/public-pages-load";
import {
  companyEntries,
  FAMILY_SLUGS,
  startupSlice,
  withTimeout,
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
  const slices = await withTimeout(db, async (tx) => {
    // The startups' jobs unpacked once for all these pages: a temporary table under the view's own name is what
    // startupSlice's queries then read. It goes with the transaction, so the report and the companies read every job.
    await tx.execute(sql`
      create temporary table packed_jobs on commit drop as
      select p.* from public.packed_jobs p join ${jobBoards} b on b.id = p.board where b.startup`);
    await tx.execute(sql`analyze packed_jobs`);
    const slices: Record<string, unknown> = {};
    const hub = await startupSlice(tx, { kind: "all" }, now, { repeats });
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
        slices[name] = { ...(await startupSlice(tx, key, now, { repeats })), builtAt: now };
    }
    return slices;
  });
  return {
    builtAt: now,
    slices,
    report: { ...(await hiringReport(db, now)), builtAt: now },
    companies: { companies: await companyEntries(db, now), builtAt: now },
  };
}
