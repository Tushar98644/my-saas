import { ROUTES } from "@/components/site/routes";
import { TextLink } from "@/components/site/text-link";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import en from "@/i18n/messages/en/students";
import type { Localize } from "@/i18n/pages";
import { rich } from "@/i18n/rich";
import { studentValues } from "@/lib/seo-pages/pages";
import { examplePath } from "@/lib/seo-pages/paths";
import type { FaqItem } from "../_components/faq-list";

type StudentsFaq = Messages["students"]["faq"];

// In the English file's order, so a translation can't reorder the questions.
const ORDER = Object.keys(en.faq) as (keyof StudentsFaq)[];

// Where each answer's <link> goes.
const LINKS: Partial<Record<keyof StudentsFaq, string>> = {
  internships: examplePath("new-grad"),
  data: ROUTES.privacy,
};

export function studentsFaq(t: StudentsFaq, format: Format, href: Localize): FaqItem[] {
  const values = studentValues((value) => format.number(value));
  return ORDER.map((key) => {
    const to = LINKS[key];
    const link = (chunk: string) => (to ? <TextLink href={href(to)}>{chunk}</TextLink> : chunk);
    return { question: t[key].question, answer: rich(t[key].answer, { link }, values) };
  });
}
