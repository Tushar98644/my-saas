import type { Locale } from "@/i18n/config";
import { SiteBrand } from "./brand";
import { siteButton } from "./button";
import { Icon } from "./icons";
import { siteNavData } from "./site-links";
import { SiteNavMenu } from "./site-nav-menu";

// The job board's bar on every other public page.
export async function SiteNav({ locale }: { locale: Locale }) {
  const nav = await siteNavData(locale);
  return (
    <SiteNavMenu
      brand={<SiteBrand href={nav.home} />}
      links={nav.links}
      copy={{
        navLabel: nav.navLabel,
        menu: nav.menu,
        pricing: nav.pricing,
        signIn: nav.signIn,
        dashboard: nav.dashboard,
        cta: nav.cta,
      }}
      icons={{
        menu: <Icon name="menu" />,
        close: <Icon name="x" />,
        chev: <Icon name="chev" />,
        arrow: <Icon name="arrow" />,
      }}
      classes={{
        wrap: "container-page",
        barCta: siteButton({ size: "sm", className: "max-sm:hidden" }),
        menuCta: siteButton({ size: "lg", className: "mt-6 w-full" }),
      }}
    />
  );
}
