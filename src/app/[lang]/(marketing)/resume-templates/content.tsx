import { TextLink } from "@/components/site/text-link";
import { FREE_TEMPLATES, PLANS } from "@/config/plans";
import { formatFor, type Format } from "@/i18n/intl";
import en from "@/data/texts/en/resume-templates.json";
import type { Localize } from "@/i18n/pages";
import { TEMPLATE_INFO, type TemplateInfo } from "@/features/resume/lib/pdf/templates";
import { DEFAULT_TEMPLATE, TEMPLATE_IDS } from "@/features/resume/lib/schema";
import { RELATED } from "@/content/pages";
import { atsPath } from "@/content/paths";
import type { FaqItem } from "@/components/marketing/faq-list";
import type { Note } from "@/components/marketing/note-rows";
import { faqItems, freeFormats, noteList } from "@/components/marketing/product-copy";
import type { TemplatesMessages } from "@/components/marketing/seo-copy";

export const proCount = TEMPLATE_IDS.length - FREE_TEMPLATES.length;

export function templatesContent(
  t: TemplatesMessages,
  format: Format,
  href: Localize,
): { common: Note[]; faq: FaqItem[] } {
  const values = {
    freeFormats: freeFormats(format),
    proCount: format.number(proCount),
    pro: PLANS.pro.name,
    free: PLANS.free.name,
    fallback: TEMPLATE_INFO[DEFAULT_TEMPLATE].name,
    classic: TEMPLATE_INFO.classic.name,
    compact: TEMPLATE_INFO.compact.name,
    developer: TEMPLATE_INFO.developer.name,
  };
  const guides = (chunk: string) => <TextLink href={href(RELATED.ats.href)}>{chunk}</TextLink>;
  const greenhouse = (chunk: string) => (
    <TextLink href={href(atsPath("greenhouse"))}>{chunk}</TextLink>
  );
  return {
    common: noteList(en.common, t.common, values),
    faq: faqItems(en.faq, t.faq, values, {
      friendly: { link: greenhouse },
      ats: { link: guides },
    }),
  };
}

export function formatInfo(t: TemplatesMessages, info: TemplateInfo): TemplateInfo {
  return { ...info, ...t.formats[info.id] };
}

const english = templatesContent(en, formatFor("en"), (path) => path);

export const COMMON: readonly { title: string; text: string }[] = english.common.map((note) => ({
  title: note.title,
  text: String(note.text),
}));

export const TEMPLATES_FAQ: readonly FaqItem[] = english.faq;
