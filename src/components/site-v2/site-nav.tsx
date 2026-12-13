import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";
import { SiteBrand } from "./brand";
import c from "./chrome.module.css";
import { Icon } from "./icons";
import k from "./kit.module.css";
import { siteNavData } from "./site-links";
import { SiteNavMenu } from "./site-nav-menu";

// The home page's nav (c4) on every other public page: its section links lead back to the home page.
export async function SiteNav({ locale }: { locale: Locale }) {
  const nav = await siteNavData(locale);
  return (
    <SiteNavMenu
      brand={<SiteBrand href={nav.home} />}
      links={nav.links}
      copy={{
        navLabel: nav.navLabel,
        menu: nav.menu,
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
        wrap: cn(k.wrap),
        barCta: cn(k.btn, k.btnSm, k.btnPri, c.navCta),
        menuCta: cn(k.btn, k.btnLg, k.btnPri, c.mCta),
      }}
    />
  );
}
