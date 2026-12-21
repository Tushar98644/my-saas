import { LanguagePicker } from "@/components/site/language-picker";
import type { LanguageLinks } from "@/components/site/page-languages";
import type { Locale } from "@/i18n/config";
import { Icon } from "./icons";
import { SiteFooterBar } from "./site-footer-bar";
import { siteFooterData } from "./site-links";

// The home page's footer (c4) on every other public page, with the payments line and the language links.
export async function SiteFooter({
  locale,
  languages,
}: {
  locale: Locale;
  languages: LanguageLinks;
}) {
  const footer = await siteFooterData(locale);
  return (
    <SiteFooterBar
      footer={footer}
      picker={
        <LanguagePicker
          label={footer.languageLabel}
          current={locale}
          links={languages}
          icon={<Icon name="globe" />}
        />
      }
    />
  );
}
