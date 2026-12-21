import { ROUTES } from "@/components/site/routes";
import { TextLink } from "@/components/site/text-link";
import { faqItems } from "@/components/marketing/product-copy";
import { candidateCount } from "@/features/match-check/lib/vocabulary";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import en from "@/data/texts/en/job-match.json";
import type { Localize } from "@/i18n/pages";

const known = Math.round(candidateCount() / 50) * 50;

// Also printed in llms-full.txt.
export function jobMatchFaq(t: Messages["jobMatch"]["faq"], format: Format, href: Localize) {
  const link = (chunk: string) => <TextLink href={href(ROUTES.pricing)}>{chunk}</TextLink>;
  return faqItems(en.faq, t, { known: format.number(known) }, { tailoring: { link } });
}
