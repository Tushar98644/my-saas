import type { BoardJob } from "./types";

// The tour's sample resume: shown as a sample, never as a real person. Fit here is a simple, honest overlap of the
// sample's words with each job's title and skills, so the cards the tour sorts are real jobs sorted by a real rule.
export const SAMPLE_RESUME = {
  name: "Maya Chen",
  headline: "Senior product designer, 7 years",
  place: "Lisbon, Portugal",
  titleWords: ["product", "designer", "design", "ux", "ui"],
  skills: [
    "figma",
    "prototyping",
    "design systems",
    "user research",
    "ux",
    "ui",
    "ios",
    "android",
    "accessibility",
    "product design",
  ],
  lines: {
    before: [
      "Led the redesign of the case review tool used by 400 analysts.",
      "Built the design system in Figma.",
      "Worked on mobile.",
    ],
    after: [
      "Redesigned a review tool 400 people use every day, cutting review time by a third.",
      " and paired with engineers on its components.",
      "Shipped iOS and Android prototypes, from Figma to TestFlight.",
    ],
  },
} as const;

const words = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

export function sampleFit(job: BoardJob): number {
  const title = new Set(words(job.title));
  const titleHits = SAMPLE_RESUME.titleWords.filter((w) => title.has(w)).length;
  const skills = job.skills.map((s) => s.toLowerCase());
  const mine = new Set<string>(SAMPLE_RESUME.skills);
  const skillHits = skills.filter((s) => mine.has(s)).length;
  const skillShare = skills.length ? skillHits / skills.length : 0.4;
  const raw = 38 + Math.min(titleHits, 2) * 18 + skillShare * 24;
  return Math.max(31, Math.min(97, Math.round(raw)));
}

export function matchedSkills(job: BoardJob): { have: string[]; missing: string[] } {
  const mine = new Set<string>(SAMPLE_RESUME.skills);
  const have: string[] = [];
  const missing: string[] = [];
  for (const skill of job.skills) (mine.has(skill.toLowerCase()) ? have : missing).push(skill);
  return { have, missing };
}
