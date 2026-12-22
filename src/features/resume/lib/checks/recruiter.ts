import fileChecksEn from "@/data/texts/en/file-checks.json";
import type { Extraction } from "@/features/resume/lib/parse/types";
import { SECTION_KEYS, type SectionKey } from "@/features/resume/lib/schema";
import {
  bulletText,
  dateStyle,
  findDateRanges,
  findEmail,
  findPhone,
  headingsInLine,
  isPresent,
  splitInlineHeading,
  splitIntoSections,
  type DateRange,
  type DateStyle,
  type HeadingKind,
  type SectionBlock,
} from "@/features/resume/lib/sections";
import { checkText } from "./text";
import type {
  CheckCopy,
  CheckFixKey,
  CheckId,
  CheckResultKey,
  CheckStatus,
  RecruiterReport,
} from "./types";

const MAX_PAGES = 2;
const MIN_WORDS = 150;
const PARAGRAPH_WORDS = 50;
const PARAGRAPH_SHARE = 0.5;
const MIN_PARAGRAPH_WORDS = 60;
const WRAPPED_LINE_SHARE = 0.85;

const STATUS_RANK: Record<CheckStatus, number> = { fail: 0, warn: 1, pass: 2 };

type Context = {
  extraction: Extraction;
  readable: boolean;
  blocks: SectionBlock[];
  sectionsFound: SectionKey[];
  email: string | null;
  phone: string | null;
  headerEmail: string | null;
  headerPhone: string | null;
};

type Finding = { status: CheckStatus; copy: CheckCopy };
type Params = CheckCopy["params"];

export function runRecruiterChecks(extraction: Extraction, now = Date.now()): RecruiterReport {
  const context = analyze(extraction);
  // The words are file-checks.json's; a page in another language rebuilds them from the copy (text.ts).
  const checks = (Object.keys(CHECKS) as CheckId[])
    .map((id) => {
      const { status, copy } = CHECKS[id](context);
      return { id, status, ...checkText(copy, fileChecksEn, "en"), copy };
    })
    .sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status]);
  const counts: Record<CheckStatus, number> = { fail: 0, warn: 0, pass: 0 };
  for (const result of checks) counts[result.status]++;
  return {
    kind: extraction.kind,
    pageCount: extraction.pageCount,
    wordCount: extraction.wordCount,
    checks,
    counts,
    readText: extraction.text,
    sectionsFound: context.sectionsFound,
    checkedAt: now,
  };
}

function analyze(extraction: Extraction): Context {
  const found = new Set<SectionKey>();
  const add = (kind: HeadingKind | undefined) => {
    if (kind && kind !== "other") found.add(kind);
  };
  for (const line of extraction.lines) {
    for (const { kind } of headingsInLine(line)) add(kind);
    for (const segment of line.split("\t")) add(splitInlineHeading(segment)?.kind);
  }
  const headerText = extraction.signals.headerFooterText;
  return {
    extraction,
    readable: extraction.signals.hasTextLayer,
    blocks: splitIntoSections(extraction.lines),
    sectionsFound: [...found],
    email: findEmail(extraction.text),
    phone: findPhone(extraction.text),
    headerEmail: headerText ? findEmail(headerText) : null,
    headerPhone: headerText ? findPhone(headerText) : null,
  };
}

function finding(
  status: CheckStatus,
  key: CheckResultKey,
  fix: CheckFixKey | null,
  params?: Params,
): Finding {
  return { status, copy: params ? { key, fix, params } : { key, fix } };
}
const pass = (key: CheckResultKey, params?: Params) => finding("pass", key, null, params);
const warn = (key: CheckResultKey, fix: CheckFixKey, params?: Params) =>
  finding("warn", key, fix, params);
const fail = (key: CheckResultKey, fix: CheckFixKey, params?: Params) =>
  finding("fail", key, fix, params);

const CHECKS: Record<CheckId, (context: Context) => Finding> = {
  "text-layer": ({ readable }) => (readable ? pass("textReadable") : fail("textMissing", "scan")),

  "contact-email": ({ readable, email, headerEmail }) => {
    if (!readable) return warn("emailNotChecked", "scan");
    if (email) return pass("emailFound", { email });
    return fail("emailMissing", headerEmail ? "moveEmail" : "addEmail");
  },

  "contact-phone": ({ readable, phone, headerPhone }) => {
    if (!readable) return warn("phoneNotChecked", "scan");
    if (phone) return pass("phoneFound", { phone });
    return warn("phoneMissing", headerPhone ? "movePhone" : "addPhone");
  },

  "contact-in-header": ({ extraction, email, phone, headerEmail, headerPhone }) => {
    if (extraction.kind === "pdf") return pass("headerPdf");
    const hiddenEmail = headerEmail && !email;
    const hiddenPhone = headerPhone && !phone;
    if (!hiddenEmail && !hiddenPhone) return pass("headerClear");
    const key =
      hiddenEmail && hiddenPhone ? "headerBoth" : hiddenEmail ? "headerEmail" : "headerPhone";
    return fail(key, "moveContact");
  },

  sections: ({ readable, sectionsFound }) => {
    if (!readable) return warn("sectionsNotChecked", "scan");
    const has = (key: SectionKey) => sectionsFound.includes(key);
    if (!has("experience")) {
      return has("projects")
        ? warn("sectionsProjectsOnly", "addExperience")
        : fail("sectionsNoWork", "nameExperience");
    }
    if (!has("skills")) {
      return has("education")
        ? warn("sectionsNoSkills", "addSkills")
        : warn("sectionsNoSkillsOrEducation", "addSkillsAndEducation");
    }
    if (!has("education")) return warn("sectionsNoEducation", "addEducation");
    return pass("sectionsFound", { sections: SECTION_KEYS.filter(has) });
  },

  columns: ({ extraction, readable }) => {
    const pdf = extraction.kind === "pdf";
    if (!readable && pdf) return warn("layoutNotChecked", "scan");
    if (!extraction.signals.columnLayout) return pass("singleColumn");
    return warn(pdf ? "columnsPdf" : "columnsDocument", "oneColumn");
  },

  tables: ({ extraction }) => {
    if (extraction.kind === "pdf") return pass("tablesPdf");
    const count = extraction.signals.tableCount;
    return count === 0 ? pass("tablesNone") : warn("tablesFound", "noTables", { count });
  },

  "text-boxes": ({ extraction }) => {
    if (extraction.kind === "pdf") return pass("textBoxesPdf");
    const count = extraction.signals.textBoxCount;
    return count === 0 ? pass("textBoxesNone") : fail("textBoxesFound", "noTextBoxes", { count });
  },

  images: ({ extraction, readable }) => {
    const count = extraction.signals.imageCount;
    if (count === 0) return pass("imagesNone");
    return readable ? warn("imagesFound", "noImages", { count }) : warn("imagePages", "scan");
  },

  icons: ({ extraction, readable }) => {
    if (!readable) return warn("iconsNotChecked", "scan");
    const count = extraction.signals.iconGlyphCount;
    return count === 0 ? pass("iconsNone") : warn("iconsFound", "noIcons", { count });
  },

  dates: ({ extraction, readable, blocks }) => {
    if (!readable) return warn("datesNotChecked", "scan");
    const { ranges, fromJobs } = jobDateRanges(blocks, extraction.signals.columnLayout);
    const [first] = ranges;
    if (!first) return warn("datesNone", "addDates");
    const sample = `${first.start} - ${first.end}`;
    if (!fromJobs) return pass("datesFound", { sample });
    const examples = new Map<DateStyle, { sample: string; uses: number }>();
    for (const date of ranges.flatMap((range) => [range.start, range.end])) {
      if (isPresent(date)) continue;
      const style = dateStyle(date);
      if (style === "season") continue;
      const entry = examples.get(style) ?? { sample: date, uses: 0 };
      entry.uses++;
      examples.set(style, entry);
    }
    const [main, other] = [...examples.values()].sort((a, b) => b.uses - a.uses);
    return main && other
      ? warn("datesMixed", "oneDateStyle", { main: main.sample, other: other.sample })
      : pass("datesConsistent", { sample });
  },

  length: ({ extraction, readable }) => {
    if (!readable) return warn("lengthNotChecked", "scan");
    const { pageCount: pages, wordCount: words } = extraction;
    if (words < MIN_WORDS) return warn("lengthShort", "addLines", { count: words });
    if (pages > MAX_PAGES) return warn("lengthLong", "trim", { count: pages });
    return pass("lengthGood", { pages, words });
  },

  bullets: ({ extraction, readable, blocks }) => {
    if (!readable) return warn("bulletsNotChecked", "scan");
    const linesOf = (keep: (block: SectionBlock) => boolean) =>
      blocks.filter(keep).flatMap((block) => block.lines);
    const jobLines = linesOf((block) => block.kind === "experience");
    const lines =
      jobLines.length > 0
        ? jobLines
        : linesOf((block) => block.kind !== null && block.kind !== "summary");
    let total = 0;
    let inParagraphs = 0;
    for (const block of textBlocks(lines, extraction.kind === "pdf")) {
      total += block.words;
      if (!block.bulleted && block.words >= PARAGRAPH_WORDS) inParagraphs += block.words;
    }
    return inParagraphs >= MIN_PARAGRAPH_WORDS && inParagraphs >= total * PARAGRAPH_SHARE
      ? warn("bulletsParagraphs", "bullets")
      : pass("bulletsGood");
  },
};

function jobDateRanges(
  blocks: readonly SectionBlock[],
  columnLayout: boolean,
): { ranges: DateRange[]; fromJobs: boolean } {
  const headerRanges = (keep: (block: SectionBlock) => boolean) =>
    blocks
      .filter(keep)
      .flatMap((block) => block.lines)
      .filter((line) => !lineHasBullet(line))
      .flatMap((line) => findDateRanges(line));
  const fromJobs = columnLayout ? [] : headerRanges((block) => block.kind === "experience");
  if (fromJobs.length > 0) return { ranges: fromJobs, fromJobs: true };
  return {
    ranges: headerRanges((block) => block.kind !== "education" && block.kind !== "certifications"),
    fromJobs: false,
  };
}

function textBlocks(
  lines: readonly string[],
  wrapsLines: boolean,
): { words: number; bulleted: boolean }[] {
  const longest = Math.max(0, ...lines.map((line) => line.length));
  const blocks: { words: number; bulleted: boolean }[] = [];
  let open = false;
  for (const line of lines) {
    const bulleted = lineHasBullet(line);
    const words = line.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
    const current = blocks.at(-1);
    if (open && current && !bulleted) current.words += words;
    else blocks.push({ words, bulleted });
    open = wrapsLines && line.length >= longest * WRAPPED_LINE_SHARE && !/[.!?]$/.test(line);
  }
  return blocks;
}

function lineHasBullet(line: string): boolean {
  return line.split("\t").some((segment) => bulletText(segment) !== null);
}
