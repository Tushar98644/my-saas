import { JsonLd } from "@/components/site/json-ld";
import { BRAND } from "@/config/brand";
import { getLocalize } from "@/i18n/publish";
import { getLocale } from "@/i18n/server";
import { appUrl } from "@/lib/env";
import { breadcrumbJsonLd } from "@/lib/seo-pages/json-ld";
import { BOARD_PATHS } from "@/lib/seo-pages/paths";

// Home, then this page, for search engines.
export async function PageCrumbs({ name, path }: { name: string; path: string }) {
  const [locale, href] = await Promise.all([getLocale(), getLocalize()]);
  const crumbs = [
    { name: BRAND.name, path: href(BOARD_PATHS.jobs) },
    { name, path: href(path) },
  ];
  return <JsonLd data={breadcrumbJsonLd(crumbs, appUrl(), locale)} />;
}
