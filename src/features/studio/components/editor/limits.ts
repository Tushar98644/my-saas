import type { BulletSection } from "@/features/resume/lib/ops";
import {
  LIMITS,
  MAX_EXTRA_ITEMS,
  MAX_EXTRA_SECTIONS,
  MAX_SECTION_TITLE_CHARS,
} from "@/features/resume/lib/schema";

export const LIST_LIMITS = {
  links: LIMITS.links,
  experience: LIMITS.experience,
  education: LIMITS.education,
  projects: LIMITS.projects,
  skillGroups: LIMITS.skillGroups,
  skillsPerGroup: LIMITS.skillItems,
  certifications: LIMITS.certifications,
  extraSections: MAX_EXTRA_SECTIONS,
  extraItems: MAX_EXTRA_ITEMS,
} as const;

export const BULLET_LIMITS: Readonly<Record<BulletSection, number>> = {
  experience: LIMITS.experienceBullets,
  education: LIMITS.educationBullets,
  projects: LIMITS.projectBullets,
  extras: LIMITS.extraBullets,
};

const { text, date } = LIMITS;

export const CHAR_LIMITS = {
  name: text,
  headline: text,
  email: LIMITS.email,
  phone: LIMITS.phone,
  location: text,
  linkLabel: LIMITS.label,
  linkUrl: LIMITS.url,
  summary: LIMITS.summary,
  bullet: LIMITS.bullet,
  jobTitle: text,
  company: text,
  jobLocation: text,
  date,
  school: text,
  degree: text,
  field: text,
  schoolLocation: text,
  projectName: text,
  projectLink: LIMITS.url,
  projectTech: LIMITS.tech,
  skillGroupLabel: LIMITS.label,
  skill: LIMITS.item,
  certName: text,
  certIssuer: text,
  certDate: date,
  sectionTitle: MAX_SECTION_TITLE_CHARS,
  extraSectionTitle: LIMITS.extraTitle,
  extraTitle: text,
  extraSubtitle: text,
  extraDate: date,
  extraDetail: LIMITS.extraDetail,
} as const;
