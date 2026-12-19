import { ROUTES } from "@/components/site/routes";
import { TextLink } from "@/components/site/text-link";
import { FREE_JOB_MATCHES, PLANS } from "@/config/plans";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import type { Localize } from "@/i18n/pages";
import { rich } from "@/i18n/rich";
import type { MessageValue } from "@/i18n/types";
import { trialOffered } from "@/lib/billing/intervals";
import { ROLE_EXAMPLES } from "@/lib/seo-pages/examples";
import { SEO_PATHS } from "@/lib/seo-pages/paths";
import type { FaqItem } from "./faq-list";
import type { PriceCopy } from "./price-copy";

type HomeMessages = Messages["home"];
type FaqKey = keyof HomeMessages["faq"]["items"];

const QUESTIONS: readonly FaqKey[] = [
  "matches",
  "apply",
  "free",
  "ats",
  "invent",
  "talk",
  "account",
  "data",
  "cancel",
  "anyJob",
];

// What people ask about Otto, for llms-full.txt.
export function homeFaq(
  t: HomeMessages,
  format: Format,
  href: Localize,
  prices: PriceCopy,
): FaqItem[] {
  const words = t.faq;
  const fixes = format.number(PLANS.free.limits.fix);
  const tailors = format.number(PLANS.free.limits.tailor);
  const values: Partial<Record<FaqKey, Record<string, MessageValue>>> = {
    matches: { matches: format.number(FREE_JOB_MATCHES), pro: PLANS.pro.name },
    apply: { pro: PLANS.pro.name },
    free: { fixes, tailors },
    account: {
      fixes,
      tailors,
      matches: format.number(FREE_JOB_MATCHES),
      pro: PLANS.pro.name,
      // With no trial on offer, the answer ends on Pro's monthly price.
      trialHeadline: trialOffered() ? prices.trialHeadline() : PLANS.pro.name,
      trialSentence: trialOffered() ? prices.trialSentence() : prices.priceSentence("pro", "month"),
    },
    anyJob: { count: format.number(ROLE_EXAMPLES.length) },
  };
  const links: Partial<Record<FaqKey, string>> = {
    data: href(ROUTES.privacy),
    anyJob: href(SEO_PATHS.resumeExamples),
  };
  return QUESTIONS.map((key) => {
    const link = links[key];
    const tags = link ? { link: (chunk: string) => <TextLink href={link}>{chunk}</TextLink> } : {};
    return {
      question: words.items[key].question,
      answer: rich(words.items[key].answer, tags, values[key]),
    };
  });
}
