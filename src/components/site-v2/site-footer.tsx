import { LanguagePicker } from "@/components/site/language-picker";
import type { LanguageLinks } from "@/components/site/page-languages";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";
import { SiteBrand } from "./brand";
import c from "./chrome.module.css";
import { Icon } from "./icons";
import k from "./kit.module.css";
import { SiteFooterView } from "./site-footer-view";
import { siteFooterData } from "./site-links";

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
      classes={{ foot: cn(c.foot, k.rail), wrap: cn(k.wrap) }}
    />
  );
}
