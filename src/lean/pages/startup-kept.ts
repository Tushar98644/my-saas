import { SEO_PATHS } from "@/content/paths";
import { cachedFromCached, keptPages } from "@/features/jobs/lib/companies/public-cache";
import { FAMILY_SLUGS, isSlug } from "@/features/jobs/lib/companies/public-slugs";
import { builtAssetNames, builtAssets } from "../assets";
import type { LeanPageResult } from "./company";
import { pageLocale } from "./page-locale";

export const FACET_ROUTE = `${SEO_PATHS.startupJobs}/[facet]`;

const ALWAYS: ReadonlySet<string> = new Set([...Object.values(FAMILY_SLUGS), "remote", "yc"]);

const jobReads = () => import("@/features/jobs/lib/companies/public-pages-load");

// What sets one release apart: its scripts, styles and pictures folder, and its own id for changed words.
const builtFiles = () =>
  [builtAssetNames(), process.env.PICTURES_URL, process.env.VERCEL_DEPLOYMENT_ID].join(" ");

// The day's city pages by name: a small item, read without the table of every city.
const listedFacets = cachedFromCached("startup-facets", async (): Promise<string[]> => {
  const { loaded, loadStartupHub, startupFacets } = await jobReads();
  return startupFacets(loaded(await loadStartupHub())).map(({ slug }) => slug);
});

const keptFacet = keptPages("startup-page", async (lang: string, slug: string) => {
  const [{ startupFacetFor }, { facetKey, loaded, loadStartupHub, loadStartupSlice }] =
    await Promise.all([import("./startup-jobs"), jobReads()]);
  return startupFacetFor(
    lang,
    slug,
    {
      hub: async () => loaded(await loadStartupHub()),
      slice: async (found) => loaded(await loadStartupSlice(facetKey(found))),
    },
    builtAssets(),
  );
});

// Most of a first answer's work is loading the renderer, so a kept page never loads it.
export async function startupFacetPage(lang: string, slug: string): Promise<LeanPageResult> {
  const known =
    (await pageLocale(lang, SEO_PATHS.startupJobs)) !== null &&
    isSlug(slug) &&
    (ALWAYS.has(slug) || (await listedFacets()).includes(slug));
  if (known) return keptFacet(builtFiles(), lang, slug);
  const { notFoundPage } = await import("./page");
  return notFoundPage(lang, FACET_ROUTE, builtAssets());
}
