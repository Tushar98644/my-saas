import { getLocalize } from "@/i18n/publish";
import { getMessages } from "@/i18n/server";
import {
  keptRead,
  loadStartupHub,
  startupFacets,
} from "@/features/jobs/lib/feed/public-pages-load";
import { SEO_PATHS, startupFacetPath } from "@/content/paths";

export type StartupLink = { label: string; href: string; n: number };
export type StartupLinks = { all: string; links: StartupLink[] };

const CITIES = 11;

// The startup jobs pages with jobs today, for the jobs page to link: remote, Y Combinator, each kind of role and the
// largest cities. None when a build has no data yet.
export async function startupLinks(): Promise<StartupLinks | null> {
  const [hub, t, board, href] = await Promise.all([
    loadStartupHub().then(keptRead),
    getMessages("jobPages"),
    getMessages("board"),
    getLocalize(),
  ]);
  if (!hub) return null;
  const facets = startupFacets(hub).filter(({ n }) => n > 0);
  const of = (kind: string) => facets.filter((facet) => facet.kind === kind);
  const shown = [...of("remote"), ...of("yc"), ...of("family"), ...of("city").slice(0, CITIES)];
  return {
    all: href(SEO_PATHS.startupJobs),
    links: shown.map((facet) => ({
      label:
        facet.kind === "family"
          ? t.families[facet.family]
          : facet.kind === "city"
            ? facet.name
            : facet.kind === "remote"
              ? board.workplace.remote
              : "Y Combinator",
      href: href(startupFacetPath(facet.slug)),
      n: facet.n,
    })),
  };
}
