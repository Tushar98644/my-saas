import { SiteBrand } from "./brand";
import { siteButton } from "./button";
import { Icon } from "./icons";
import type { SiteNavData } from "./site-links";
import { SiteNavMenu } from "./site-nav-menu";

export function SiteNavBar({ nav }: { nav: SiteNavData }) {
  return (
    <SiteNavMenu
      brand={<SiteBrand href={nav.home} />}
      links={nav.links}
      copy={{
        navLabel: nav.navLabel,
        menu: nav.menu,
        pricing: nav.pricing,
        signIn: nav.signIn,
        member: nav.member,
        cta: nav.cta,
      }}
      icons={{
        menu: <Icon name="menu" />,
        close: <Icon name="x" />,
        chev: <Icon name="chev" />,
        arrow: <Icon name="arrow" />,
        saved: <Icon name="bookmark" />,
      }}
      classes={{
        wrap: "container-page",
        barCta: siteButton({ size: "sm", className: "max-sm:hidden" }),
        menuCta: siteButton({ size: "lg", className: "mt-6 w-full" }),
      }}
    />
  );
}
