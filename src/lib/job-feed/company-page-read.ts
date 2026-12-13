import { cache } from "react";
import { getDb } from "@/db/client";
import { log } from "@/lib/log";
import { readCompanyPage, type CompanyPageData } from "./company-pages";
import { isSlug } from "./public-pages";

// A company page's facts: one row by its slug, built daily on GitHub's runner (company-pages.ts). No
// unstable_cache: the page itself is kept 3 days. A company with no row (before the first build, after a build
// that stopped part-way, or new since the last one, which the sitemap already lists) is read live from the
// day's companies list, as before the rows, so a listed company never gets a 404. Null only when no company
// has that slug. A failed read throws, so the page kept is never a 404.
// Its own module, apart from public-pages-load.ts: that one imports the 1.6 MB city list, which a company
// page function would otherwise load on every cold start though the rows already carry the city names.
export const companyPage = cache(async (slug: string): Promise<CompanyPageData | null> => {
  if (!isSlug(slug)) return null;
  let found: CompanyPageData | null;
  try {
    found = await readCompanyPage(await getDb(), slug);
  } catch (error) {
    log.warn("jobs.company_failed", {}, error);
    throw new Error("public job pages: the read failed", { cause: error });
  }
  if (found) return found;
  const [load, { companyPageData }, { cityById }] = await Promise.all([
    import("./public-pages-load"),
    import("./company-pages"),
    import("@/lib/geo/cities"),
  ]);
  const company = load.companyBySlug(load.loaded(await load.loadCompanies()).companies, slug);
  if (!company) return null;
  return companyPageData(company, load.loaded(await load.loadCompanyDetail(company)), cityById);
});
