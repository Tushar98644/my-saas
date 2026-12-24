import SAMPLE from "@/data/resume/sample.json";
import { DEFAULT_SECTION_ORDER, DEFAULT_TEMPLATE, newBullet, newId, type Resume } from "./schema";

const withId = <T extends object>(item: T) => ({ id: newId(), ...item });
const withLines = <T extends { bullets: string[] }>(item: T) => ({
  ...withId(item),
  bullets: item.bullets.map((text) => newBullet(text)),
});

export function createSampleResume(now = Date.now()): Resume {
  const sample = structuredClone(SAMPLE);
  return {
    id: newId(),
    version: 1,
    title: sample.title,
    basics: { ...sample.basics, links: sample.basics.links.map(withId) },
    summary: sample.summary,
    experience: sample.experience.map(withLines),
    education: sample.education.map(withLines),
    projects: sample.projects.map(withLines),
    skills: sample.skills.map(withId),
    certifications: sample.certifications.map(withId),
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    source: "sample",
    tailor: null,
    template: DEFAULT_TEMPLATE,
    extras: [],
    createdAt: now,
    updatedAt: now,
  };
}
