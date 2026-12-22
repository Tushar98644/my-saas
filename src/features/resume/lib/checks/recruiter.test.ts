import { describe, expect, it } from "vitest";
import fileChecks from "@/data/texts/en/file-checks.json";
import type { Extraction } from "@/features/resume/lib/parse/types";
import { runRecruiterChecks } from "./recruiter";
import { localizeCheck } from "./text";
import type { CheckResultKey } from "./types";

const JOBS = ["Experience", "Acme, Engineer  Jan 2020 - Mar 2022", "• Built it"];
const SKILLS = ["Skills", "Go, SQL"];
const SCHOOL = ["Education", "MIT 2010 - 2014"];
const REACH = "jo@acme.com +1 415 555 2671";
const FULL = [REACH, ...JOBS, ...SKILLS, ...SCHOOL];

type Changes = Partial<Omit<Extraction, "signals">> & Partial<Extraction["signals"]>;

function report({ kind, lines = FULL, pageCount = 1, wordCount = 400, ...signals }: Changes) {
  return runRecruiterChecks({
    kind: kind ?? "docx",
    text: lines.join("\n"),
    lines,
    pageCount,
    wordCount,
    pages: [],
    signals: {
      hasTextLayer: true,
      columnLayout: false,
      imageCount: 0,
      tableCount: 0,
      textBoxCount: 0,
      headerFooterText: "",
      iconGlyphCount: 0,
      ...signals,
    },
  });
}

// Each file and its results in the report's order; together they reach every result.
const FILES: [string, Changes, string][] = [
  [
    "a good document",
    {},
    "textReadable emailFound phoneFound headerClear sectionsFound singleColumn tablesNone textBoxesNone imagesNone iconsNone datesConsistent lengthGood bulletsGood",
  ],
  [
    "a good PDF",
    { kind: "pdf" },
    "textReadable emailFound phoneFound headerPdf sectionsFound singleColumn tablesPdf textBoxesPdf imagesNone iconsNone datesConsistent lengthGood bulletsGood",
  ],
  [
    "a scan",
    { kind: "pdf", lines: [], hasTextLayer: false, imageCount: 1 },
    "textMissing emailNotChecked phoneNotChecked sectionsNotChecked layoutNotChecked imagePages iconsNotChecked datesNotChecked lengthNotChecked bulletsNotChecked headerPdf tablesPdf textBoxesPdf",
  ],
  [
    "a busy document",
    {
      lines: [...JOBS, "Beta, Dev 05/2017 - 06/2019", ...SKILLS],
      imageCount: 1,
      tableCount: 1,
      textBoxCount: 2,
      iconGlyphCount: 3,
      headerFooterText: REACH,
      pageCount: 3,
    },
    "emailMissing headerBoth textBoxesFound phoneMissing sectionsNoEducation tablesFound imagesFound iconsFound datesMixed lengthLong textReadable singleColumn bulletsGood",
  ],
  [
    "columns in a PDF",
    { kind: "pdf", columnLayout: true, lines: [...JOBS, ...SCHOOL] },
    "emailMissing phoneMissing sectionsNoSkills columnsPdf textReadable headerPdf tablesPdf textBoxesPdf imagesNone iconsNone datesFound lengthGood bulletsGood",
  ],
  [
    "columns in a document",
    { columnLayout: true, lines: JOBS, wordCount: 20 },
    "emailMissing phoneMissing sectionsNoSkillsOrEducation columnsDocument lengthShort textReadable headerClear tablesNone textBoxesNone imagesNone iconsNone datesFound bulletsGood",
  ],
  [
    "an email in the header",
    { headerFooterText: "jo@acme.com", lines: ["Projects", "Thing"] },
    "emailMissing headerEmail phoneMissing sectionsProjectsOnly datesNone textReadable singleColumn tablesNone textBoxesNone imagesNone iconsNone lengthGood bulletsGood",
  ],
  [
    "a phone in the header",
    { headerFooterText: "+1 415 555 2671", lines: ["Summary", "Hi"] },
    "emailMissing headerPhone sectionsNoWork phoneMissing datesNone textReadable singleColumn tablesNone textBoxesNone imagesNone iconsNone lengthGood bulletsGood",
  ],
  [
    "paragraphs",
    { lines: ["Experience", "word ".repeat(70).trim()] },
    "emailMissing phoneMissing sectionsNoSkillsOrEducation datesNone bulletsParagraphs textReadable headerClear singleColumn tablesNone textBoxesNone imagesNone iconsNone lengthGood",
  ],
];

describe("runRecruiterChecks", () => {
  it.each(FILES)("reads %s", (_name, changes, expected) => {
    const { checks } = report(changes);
    expect(checks.map(({ copy }) => copy!.key).join(" ")).toBe(expected);
    for (const { status, fix } of checks) expect(fix === null).toBe(status === "pass");
  });

  it("has a file above for every result", () => {
    const seen = new Set(FILES.flatMap(([, , results]) => results.split(" ")));
    expect([...seen].sort()).toEqual(Object.keys(fileChecks.results).sort());
  });

  it("fills in the counts, names and dates", () => {
    const details = report(FILES[3]![1]).checks.map(({ detail }) => detail);
    expect(details).toContain(
      "Your email and phone number are only in the page header or footer. Many systems skip those, so they never see them.",
    );
    expect(details).toContain(
      "Your file has 2 text boxes. Many systems skip text boxes entirely, so that text may never be read.",
    );
    expect(details.join()).toContain('like "Jan 2020" and "05/2017"');
    expect(report({}).checks.map(({ detail }) => detail)).toContain(
      "We found Experience, Education and Skills.",
    );
  });
});

describe("localizeCheck", () => {
  it("keeps the English of a report saved without its copy, or with a result since dropped", () => {
    const { copy, ...saved } = report({}).checks[0]!;
    const dropped = { ...saved, copy: { ...copy!, key: "gone" as CheckResultKey } };
    expect(localizeCheck(saved, fileChecks, "es")).toBe(saved);
    expect(localizeCheck(dropped, fileChecks, "es")).toBe(dropped);
  });
});
