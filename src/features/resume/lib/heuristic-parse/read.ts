import { TEXT_LIMITS } from "@/config/plans";
import { withDetectedLang } from "../lang";
import { parseBasics } from "./basics";
import { addEducation } from "./education";
import { parseExperience } from "./experience";
import { addExtra, parseExtra } from "./extras";
import { parseProjects } from "./projects";
import { parseCertifications, parseSkills } from "./skills";
import { clip, isProse, paragraph, toLines } from "./text";
import {
  LIMITS,
  emptyResume,
  MAX_EXTRA_SECTIONS,
  SECTION_KEYS,
  type ExtraSection,
  type Resume,
  type SectionKey,
} from "../schema";
import { extraKindOf, splitInlineHeading, splitIntoSections } from "../sections";

const MAX_LINES = 2_000;

export const resumeInput = (text: string): string =>
  typeof text === "string" ? text.slice(0, TEXT_LIMITS.resumeChars) : "";
export const summaryOnly = (input: string, now: number): Resume => ({
  ...emptyResume(now),
  source: "import",
  summary: clip(input, LIMITS.summary),
});

// For code that only reads the result, like the match: no schema check, so its library stays out of that bundle.
export function looseParse(text: string, now = Date.now()): Resume {
  const input = resumeInput(text);
  try {
    return withDetectedLang(parseText(input, now));
  } catch {
    return summaryOnly(input, now);
  }
}

export function parseText(text: string, now: number): Resume {
  const lines = toLines(text).slice(0, MAX_LINES);
  const blocks = splitIntoSections(lines);
  const first = blocks[0];
  const top = first && first.kind === null ? first.lines : [];
  const isInlineSkills = (line: string) => splitInlineHeading(line)?.kind === "skills";
  const preamble = top.filter((line) => !isInlineSkills(line));
  const sections = blocks.filter((block) => block.kind !== null);

  // References list other people's phone numbers, so they're never searched for contact details.
  const contactText = blocks
    .filter((block) => !/r[eé]f[eé]r/i.test(block.heading))
    .flatMap((block) => block.lines)
    .join("\n");
  const { basics, leftovers } = parseBasics(preamble, contactText);

  const resume: Resume = { ...emptyResume(now), source: "import", basics };
  resume.skills.push(...parseSkills(top.filter(isInlineSkills)));
  const summaries: string[] = [];
  const order: SectionKey[] = [];
  const extras: ExtraSection[] = [];
  for (const block of sections) {
    const extraKind =
      block.kind === "other" || block.kind === "experience" ? extraKindOf(block.heading) : null;
    if (extraKind) {
      addExtra(extras, parseExtra(block, extraKind));
      continue;
    }
    if (block.kind && block.kind !== "other" && !order.includes(block.kind)) order.push(block.kind);
    if (block.kind === "summary") summaries.push(paragraph(block.lines));
    else if (block.kind === "experience") resume.experience.push(...parseExperience(block.lines));
    else if (block.kind === "education") addEducation(resume.education, block);
    else if (block.kind === "projects") resume.projects.push(...parseProjects(block.lines));
    else if (block.kind === "skills") resume.skills.push(...parseSkills(block.lines));
    else if (block.kind === "certifications")
      resume.certifications.push(...parseCertifications(block.lines));
  }
  if (summaries.length === 0)
    summaries.push(paragraph(sections.length === 0 ? leftovers : leftovers.filter(isProse)));

  resume.summary = clip(summaries.filter(Boolean).join("\n\n"), LIMITS.summary);
  resume.experience = resume.experience.slice(0, LIMITS.experience);
  resume.education = resume.education.slice(0, LIMITS.education);
  resume.projects = resume.projects.slice(0, LIMITS.projects);
  resume.skills = resume.skills.slice(0, LIMITS.skillGroups);
  resume.certifications = resume.certifications.slice(0, LIMITS.certifications);
  resume.extras = extras.slice(0, MAX_EXTRA_SECTIONS);
  resume.sectionOrder = [...order, ...SECTION_KEYS.filter((key) => !order.includes(key))];
  return resume;
}
