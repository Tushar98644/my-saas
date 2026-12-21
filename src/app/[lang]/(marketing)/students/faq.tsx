import { faqItems } from "@/components/marketing/product-copy";
import { ROUTES } from "@/components/site/routes";
import { TextLink } from "@/components/site/text-link";
import { studentValues } from "@/content/pages";
import { examplePath } from "@/content/paths";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import en from "@/data/texts/en/students.json";
import type { Localize } from "@/i18n/pages";

// Also printed in llms-full.txt.
export function studentsFaq(t: Messages["students"]["faq"], format: Format, href: Localize) {
  const linkTo = (path: string) => ({
    link: (chunk: string) => <TextLink href={href(path)}>{chunk}</TextLink>,
  });
  return faqItems(en.faq, t, studentValues(format.number), {
    internships: linkTo(examplePath("new-grad")),
    data: linkTo(ROUTES.privacy),
  });
}
