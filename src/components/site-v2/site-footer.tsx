import { LanguagePicker } from "@/components/site/language-picker";
import type { LanguageLinks } from "@/components/site/page-languages";
import type { Locale } from "@/i18n/config";
import { SiteBrand } from "./brand";
import { Icon } from "./icons";
import { SiteFooterView } from "./site-footer-view";
import { siteFooterData } from "./site-links";

const FOOT =
  "relative overflow-hidden pt-14 before:absolute before:top-0 before:right-[max(var(--px),calc((100%_-_1160px)/2))] before:left-[max(var(--px),calc((100%_-_1160px)/2))] before:h-px before:bg-(--line) max-sm:pt-11";

export { siteFooterColumns, type SiteFooterColumn } from "./site-links";

// The home page's footer (c4) on every other public page, with the payments line and the language links (none on the 404).
export async function SiteFooter({
  locale,
  languages,
}: {
  locale: Locale;
  languages?: LanguageLinks;
}) {
  const footer = await siteFooterData(locale);
  return (
    <SiteFooterView
      brand={<SiteBrand href={footer.home} />}
      tagline={footer.tagline}
      label={footer.label}
      columns={footer.columns}
      year={footer.year}
      payments={footer.payments}
      picker={
        languages ? (
          <LanguagePicker
            label={footer.languageLabel}
            current={locale}
            links={languages}
            icon={<Icon name="globe" />}
          />
        ) : undefined
      }
      classes={{ foot: FOOT, wrap: "mx-auto w-(--fw) px-(--px)" }}
    />
  );
}
