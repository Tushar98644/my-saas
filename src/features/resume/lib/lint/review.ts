import { resumeLang } from "@/features/resume/lib/lang";
import { listBullets } from "@/features/resume/lib/ops";
import type { Resume } from "@/features/resume/lib/schema";
import { findTermIn } from "@/features/tailor/lib/keywords";
import { refPlace } from "@/features/tailor/lib/place";
import { textTokens } from "@/features/tailor/lib/tokens";
import type { Locale } from "@/i18n/config";
import { fmt, selectPlural } from "@/i18n/format";
import type { PluralForms } from "@/i18n/types";
import { lintResume, lintSummary } from "./bullets";
import { issueText, joinList, type LintMessages } from "./i18n";
import type { LintIssueId, LintSeverity, ResumeLint } from "./types";

type ReviewItemId = LintIssueId | "first-look" | "summary-voice" | "skills-unshown" | "headline";

export type ReviewTarget =
  | { kind: "line"; bulletId: string }
  | { kind: "entry"; entryId: string }
  | { kind: "summary" }
  | { kind: "basics" };

export type ReviewLine = { target: ReviewTarget; place: string; text: string; message: string };

export type ReviewItem = {
  id: ReviewItemId;
  severity: LintSeverity;
  title: string;
  reason: string;
  lines: ReviewLine[];
  more: number;
  target: ReviewTarget | null;
};

export type ResumeReview = {
  items: ReviewItem[];
  top: ReviewItem[];
};

// The lint namespace of the reader's language.
type Words = { t: LintMessages; locale: Locale };

export const MAX_TOP = 3;
const MAX_LINES = 5;
const MAX_NUMBER_LINES = 3;
const MAX_SKILL_NAMES = 5;
const MAX_SKILL_WORDS = 3;

const RANK: Record<ReviewItemId, number> = {
  "first-look": 0,
  duty: 1,
  "no-result": 2,
  "weak-start": 3,
  "first-person": 4,
  "summary-voice": 5,
  "stock-phrase": 6,
  "too-long": 7,
  tense: 8,
  headline: 9,
  "skills-unshown": 10,
  passive: 11,
  vague: 12,
  duplicate: 13,
  "too-short": 14,
  "no-method": 15,
  "no-number": 16,
  punctuation: 17,
};
const FILLERS: readonly ReviewItemId[] = ["no-number", "punctuation"];

const counted = (forms: PluralForms, count: number, locale: Locale) =>
  fmt(selectPlural(locale, forms, count), { count });

const capped = (lines: ReviewLine[], cap = MAX_LINES) => ({
  lines: lines.slice(0, cap),
  more: Math.max(0, lines.length - cap),
  target: lines[0]?.target ?? null,
});

function summaryItem(resume: Resume, { t, locale }: Words): ReviewItem | null {
  const issues = lintSummary(resume.summary, resumeLang(resume));
  if (issues.length === 0) return null;
  const words = t.review.summary;
  const variant =
    issues.length > 1 ? "both" : issues[0]?.id === "first-person" ? "firstPerson" : "stock";
  const line: ReviewLine = {
    target: { kind: "summary" },
    place: words.place,
    text: resume.summary.trim(),
    message: issues.map((issue) => issueText(issue, t, locale)).join(" "),
  };
  return {
    id: "summary-voice",
    severity: "high",
    title: words[variant],
    reason: words.reason,
    ...capped([line]),
  };
}

function firstLookItem(resume: Resume, { t, locale }: Words): ReviewItem | null {
  const words = t.review.firstLook;
  const found = resume.experience.flatMap((job): ReviewLine[] => {
    if (job.hidden) return [];
    const missing = [
      job.title.trim() ? null : words.parts.title,
      job.company.trim() ? null : words.parts.company,
      job.startDate.trim() ? null : words.parts.dates,
    ].filter((part) => part !== null);
    if (missing.length === 0) return [];
    const { title, company } = job;
    const label =
      title.trim() && company.trim()
        ? fmt(words.at, { title, company })
        : title.trim()
          ? title
          : company.trim()
            ? company
            : words.aJob;
    const message = fmt(words.missing, { parts: joinList(missing, locale, "disjunction") });
    return [{ target: { kind: "entry", entryId: job.id }, place: label, text: label, message }];
  });
  if (found.length === 0) return null;
  return {
    id: "first-look",
    severity: "high",
    title: counted(words.title, found.length, locale),
    reason: words.reason,
    ...capped(found),
  };
}

function headlineItem(resume: Resume, { t }: Words): ReviewItem | null {
  if (resume.basics.headline.trim()) return null;
  const { title, reason } = t.review.headline;
  const target: ReviewTarget = { kind: "basics" };
  return { id: "headline", severity: "low", title, reason, lines: [], more: 0, target };
}

function skillsItem(resume: Resume, { t, locale }: Words): ReviewItem | null {
  const shown = listBullets(resume)
    .filter((ref) => ref.section === "experience" || ref.section === "projects")
    .map((ref) => ref.text)
    .join("\n");
  const tokens = textTokens(shown);
  const seen = new Set<string>();
  const unshown: string[] = [];
  for (const group of resume.skills) {
    for (const raw of group.items) {
      const skill = raw.trim();
      const key = skill.toLowerCase();
      if (!skill || seen.has(key) || skill.split(/\s+/).length > MAX_SKILL_WORDS) continue;
      seen.add(key);
      if (!findTermIn(shown, tokens, skill).found) unshown.push(skill);
    }
  }
  const count = unshown.length;
  if (count === 0) return null;
  const words = t.review.skills;
  const named = unshown.slice(0, MAX_SKILL_NAMES);
  const rest = count - named.length;
  const skills =
    rest > 0 ? fmt(words.more, { names: named.join(", "), count: rest }) : joinList(named, locale);
  const first = listBullets(resume).find((ref) => ref.section === "experience" && ref.text.trim());
  return {
    id: "skills-unshown",
    severity: "low",
    title: counted(words.title, count, locale),
    reason: fmt(selectPlural(locale, words.reason, count), { skills }),
    lines: [],
    more: 0,
    target: first ? { kind: "line", bulletId: first.bulletId } : null,
  };
}

function lineGroups(resume: Resume, lint: ResumeLint, { t, locale }: Words): ReviewItem[] {
  const words = t.review;
  const byId = new Map<LintIssueId, { severity: LintSeverity; lines: ReviewLine[] }>();
  for (const ref of listBullets(resume)) {
    if (!ref.text.trim() || !Object.hasOwn(lint.byBullet, ref.bulletId)) continue;
    for (const issue of lint.byBullet[ref.bulletId] ?? []) {
      const group = byId.get(issue.id) ?? { severity: issue.severity, lines: [] };
      group.lines.push({
        target: { kind: "line", bulletId: ref.bulletId },
        place: refPlace(ref, { at: words.firstLook.at, ...words.places }),
        text: ref.text.trim(),
        message: issueText(issue, t, locale),
      });
      byId.set(issue.id, group);
    }
  }
  return [...byId].map(([id, { severity, lines }]) => ({
    id,
    severity,
    title: counted(words.groups[id].title, lines.length, locale),
    reason: words.groups[id].reason,
    ...capped(lines, id === "no-number" ? MAX_NUMBER_LINES : MAX_LINES),
  }));
}

export function rankReview(items: readonly ReviewItem[]): ResumeReview {
  const sorted = [...items].sort(
    (a, b) =>
      (a.severity === b.severity ? 0 : a.severity === "high" ? -1 : 1) || RANK[a.id] - RANK[b.id],
  );
  const top = sorted.filter((item) => !FILLERS.includes(item.id)).slice(0, MAX_TOP);
  for (const id of FILLERS) {
    const filler = sorted.find((item) => item.id === id);
    if (filler && top.length < MAX_TOP) top.push(filler);
  }
  return { items: sorted, top };
}

export function reviewResume(
  resume: Resume,
  t: LintMessages,
  locale: Locale,
  lint: ResumeLint = lintResume(resume),
): ResumeReview {
  const words = { t, locale };
  const items = [
    firstLookItem(resume, words),
    summaryItem(resume, words),
    headlineItem(resume, words),
    skillsItem(resume, words),
    ...lineGroups(resume, lint, words),
  ].filter((item): item is ReviewItem => item !== null);
  return rankReview(items);
}
