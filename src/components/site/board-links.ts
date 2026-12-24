import type { Locale } from "@/i18n/config";
import { formatFor } from "@/i18n/intl";
import { loadMessages } from "@/i18n/messages";
import { localizer, pageKey } from "@/i18n/pages";
import { publishedPages } from "@/i18n/publish";
import { proOffer } from "@/config/offer";
import { ROUTES } from "@/components/site/routes";
import { FIRST_MONTH } from "@/config/plans";
import { BOARD_PATHS } from "@/content/paths";

type SiteLink = { href: string; label: string };

// The account's label holds {email}.
export type MemberNav = {
  links: SiteLink[];
  getPro: SiteLink;
  saved: SiteLink;
  account: SiteLink;
};

export type BoardNav = {
  home: string;
  links: SiteLink[];
  pricing: SiteLink;
  signIn: SiteLink;
  member: MemberNav;
};

export async function boardNav(locale: Locale): Promise<BoardNav> {
  const [{ nav }, board, published] = await Promise.all([
    loadMessages(locale, "site"),
    loadMessages(locale, "boardFrame"),
    publishedPages(locale),
  ]);
  const href = localizer(locale, published);
  const pages: [path: string, label: string][] = [
    [BOARD_PATHS.jobs, nav.jobs],
    [BOARD_PATHS.companies, nav.companies],
    [BOARD_PATHS.salaries, nav.salaries],
    [BOARD_PATHS.map, nav.map],
    [BOARD_PATHS.tools, nav.tools],
  ];
  return {
    home: href(BOARD_PATHS.jobs),
    links: pages.flatMap(([path, label]) => {
      const key = pageKey(path);
      return key !== null && published.has(key) ? [{ href: href(path), label }] : [];
    }),
    pricing: {
      href: href(BOARD_PATHS.pricing),
      label: proOffer(formatFor(locale), board.nav, FIRST_MONTH.on),
    },
    signIn: { href: href(BOARD_PATHS.signIn), label: nav.signIn },
    member: {
      links: [
        { href: ROUTES.dashboardApplications, label: board.nav.myJobs },
        { href: ROUTES.dashboardResumes, label: board.nav.resumes },
      ],
      getPro: { href: href(BOARD_PATHS.pricing), label: board.nav.getPro },
      saved: { href: `${href(BOARD_PATHS.jobs)}?saved=1`, label: board.nav.saved },
      account: { href: ROUTES.dashboardAccount, label: board.nav.account },
    },
  };
}
