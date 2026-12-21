import type { Locale } from "@/i18n/config";
import { siteNavData } from "./site-links";
import { SiteNavBar } from "./site-nav-bar";

export async function SiteNav({ locale }: { locale: Locale }) {
  return <SiteNavBar nav={await siteNavData(locale)} />;
}
