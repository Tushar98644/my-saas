import DATA from "@/data/ats/en.json";
import type { Locale } from "@/i18n/config";
import { formatFor } from "@/i18n/intl";
import { fmt } from "@/i18n/format";
import ENGLISH from "@/data/texts/en/ats.json";
import type { PluralForms, Translation } from "@/i18n/types";
import { HIRING_SYSTEMS } from "@/features/jobs/lib/ats/systems";
import type {
  HiringNote,
  HiringSystem,
  HiringSystemId,
  NoteTopic,
} from "@/features/jobs/lib/ats/types";
import { joinList } from "@/features/resume/lib/lint/i18n";
import { SEO_LIMITS } from "@/lib/seo/limits";
import { withWords } from "./words";

type GuideIntro = {
  what: string;
  spot: string;
};

const INTROS: Record<HiringSystemId, GuideIntro> = DATA.intros;

const TOPIC_ORDER: readonly NoteTopic[] = ["file", "search", "screening", "ai", "review"];

type AtsMessages = Translation<typeof ENGLISH>;

export type GuideWords = { locale: Locale; t: AtsMessages };

const IN_ENGLISH: GuideWords = { locale: "en", t: ENGLISH };

const TOPIC_TITLES: Record<NoteTopic, string> = ENGLISH.topics.titles;

type GuideSection = { topic: NoteTopic; title: string; notes: readonly HiringNote[] };
export type GuideSource = { label: string; url: string; topics: NoteTopic[]; byTopic?: boolean };

export type AtsGuide = HiringSystem & GuideIntro & { sections: readonly GuideSection[] };

export const ATS_IDS = Object.keys(HIRING_SYSTEMS) as HiringSystemId[];

export function isAtsId(value: string): value is HiringSystemId {
  return Object.hasOwn(HIRING_SYSTEMS, value);
}

// The same systems as FORM_PLATFORMS in extension/src/forms/platforms.ts.
const FILLED_FORMS: readonly string[] = ["workday", "greenhouse", "lever", "ashby"];

export const extensionFills = (system: string | null): boolean =>
  system !== null && FILLED_FORMS.includes(system);

const REJECTED = "instant-rejection-knockout-questions";
const STATUSES = "greenhouse-icims-taleo-application-status";
const FILES = "can-ats-read-pdf";

export const GUIDE_ARTICLES: Record<HiringSystemId, readonly string[]> = {
  greenhouse: [STATUSES, REJECTED, FILES],
  lever: [STATUSES, REJECTED, FILES],
  ashby: [STATUSES, REJECTED],
  workday: ["workday-application-status", "workday-resume-autofill-not-working", REJECTED],
  icims: [STATUSES, REJECTED],
  taleo: [STATUSES, REJECTED, FILES],
  successfactors: [STATUSES, REJECTED, FILES],
  smartrecruiters: [REJECTED, FILES],
  workable: [REJECTED, FILES],
  bamboohr: [REJECTED, FILES],
  jobvite: [STATUSES, FILES],
  recruitee: [FILES, REJECTED],
  teamtailor: [REJECTED, FILES],
};

export const GENERAL_ADVICE: readonly { title: string; text: string }[] = DATA.general;

export type AtsTranslation = {
  intros: Record<HiringSystemId, GuideIntro>;
  notes: Record<
    HiringSystemId,
    readonly { fact: string; todo: string; source: { label: string } }[]
  >;
  general: readonly { title: string; text: string }[];
  screeningTip: string;
};

export function atsGuide(
  id: HiringSystemId,
  translation?: AtsTranslation,
  titles: Record<NoteTopic, string> = TOPIC_TITLES,
): AtsGuide {
  const system = HIRING_SYSTEMS[id];
  const notes: readonly HiringNote[] = translation
    ? withWords(system.notes, translation.notes[id])
    : system.notes;
  const sections = TOPIC_ORDER.flatMap((topic) => {
    const shown = notes.filter((note) => note.topic === topic);
    return shown.length ? [{ topic, title: titles[topic], notes: shown }] : [];
  });
  return { ...system, notes, ...(translation?.intros[id] ?? INTROS[id]), sections };
}

export const ATS_GUIDES: readonly AtsGuide[] = ATS_IDS.map((id) => atsGuide(id));

export function generalAdvice(
  translation?: AtsTranslation,
): readonly { title: string; text: string }[] {
  return translation ? withWords(GENERAL_ADVICE, translation.general) : GENERAL_ADVICE;
}

export function guideSources(
  guide: Pick<HiringSystem, "notes">,
  words: GuideWords = IN_ENGLISH,
): GuideSource[] {
  const seen = new Map<string, GuideSource>();
  for (const { source, topic } of guide.notes) {
    const entry = seen.get(source.url) ?? { label: source.label, url: source.url, topics: [] };
    if (!entry.topics.includes(topic)) entry.topics.push(topic);
    seen.set(source.url, entry);
  }
  const sources = [...seen.values()];
  const shared = (label: string) => sources.filter((source) => source.label === label).length > 1;
  const named = sources.map((source) =>
    shared(source.label)
      ? {
          ...source,
          label: fmt(words.t.sources.on, {
            label: source.label,
            topics: topicList(source.topics, words),
          }),
          byTopic: true,
        }
      : source,
  );
  return named.map((source, index) => {
    const earlier = named.slice(0, index).filter((other) => other.label === source.label);
    if (!earlier.length) return source;
    const label = fmt(words.t.sources.nth, { label: source.label, count: earlier.length + 1 });
    return { ...source, label };
  });
}

const TIP_ORDER: readonly NoteTopic[] = ["file", "search", "ai", "review", "screening"];

// A card shows the tip without its fact, so "these" or "those" would point at nothing.
const LEANS_ON_FACT = /\b(?:these|those)\b/i;

const ANSWER_THESE = /^Answer these\b/;

export function topTip(
  guide: Pick<HiringSystem, "notes">,
  translated?: { notes: readonly HiringNote[]; screeningTip: string },
): string {
  const notes = TIP_ORDER.flatMap((topic) => guide.notes.filter((note) => note.topic === topic));
  const note = notes.find((entry) => !LEANS_ON_FACT.test(entry.todo)) ?? notes[0];
  if (!note) return "";
  if (!translated) return note.todo.replace(ANSWER_THESE, "Answer screening questions");
  if (ANSWER_THESE.test(note.todo)) return translated.screeningTip;
  return translated.notes[guide.notes.indexOf(note)]?.todo ?? note.todo;
}

export function readsFiles(guide: AtsGuide): boolean {
  return guide.sections.some((section) => section.topic === "file");
}

const MIN_INDEXED_NOTES = 2;

export function isIndexed(guide: Pick<HiringSystem, "notes">): boolean {
  return guide.notes.length >= MIN_INDEXED_NOTES;
}

export const INDEXED_ATS_GUIDES: readonly AtsGuide[] = ATS_GUIDES.filter(isIndexed);

export function guideHeadline(guide: AtsGuide, words: GuideWords = IN_ENGLISH): string {
  const { reads, does } = words.t.headline;
  return fmt(readsFiles(guide) ? reads : does, { name: guide.name });
}

export function topicList(topics: readonly NoteTopic[], words: GuideWords = IN_ENGLISH): string {
  return joinList(
    topics.map((topic) => words.t.topics.phrases[topic]),
    words.locale,
  );
}

export function guideDescription(guide: AtsGuide, words: GuideWords = IN_ENGLISH): string {
  const { t, locale } = words;
  const topics = guide.sections.map((section) => section.topic);
  const plural = (forms: PluralForms) => formatFor(locale).plural(forms, guide.notes.length);
  const values = {
    name: guide.name,
    topics: topicList(topics, words),
    short: joinList(
      topics.map((topic) => t.topics.short[topic]),
      locale,
    ),
    sourced: plural(t.description.sourced),
    brief: plural(t.description.brief),
  };
  const filled = <K extends string>(english: Record<K, string>, given: Record<K, string>) =>
    (Object.keys(english) as K[]).map((key) => fmt(given[key] as string, values));
  const intros = filled(ENGLISH.description.intros, t.description.intros);
  const endings = filled(ENGLISH.description.endings, t.description.endings);
  const options = intros.flatMap((intro) => endings.map((ending) => `${intro} ${ending}`));
  const { min, max } = SEO_LIMITS.description;
  const fits = (text: string) => text.length <= max;
  return (
    options.find((text) => fits(text) && text.length >= min) ??
    options.find(fits) ??
    options.at(-1)!
  );
}
