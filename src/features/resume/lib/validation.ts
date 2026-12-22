import { z } from "zod";
import { CONTENT_LANGS } from "@/i18n/languages";
import {
  COVER_LETTER_CHARS,
  DEFAULT_TEMPLATE,
  DESIGN_ACCENTS,
  DESIGN_DENSITIES,
  DESIGN_FONTS,
  EXTRA_KINDS,
  JOB_TEXT_CHARS,
  LIMITS,
  MAX_EXTRA_ITEMS,
  MAX_EXTRA_SECTIONS,
  MAX_SAVED_REQUIREMENTS,
  MAX_SECTION_TITLE_CHARS,
  SAVED_REQUIREMENT_LIMITS,
  SECTION_KEYS,
  TEMPLATE_IDS,
  type SectionKey,
} from "./schema";

const text = (max = 2_000) => z.string().max(max);

const id = z.string().min(1).max(64);

// Fields added after launch stay optional: localStorage copies are never re-parsed.
const hiddenFlag = z.boolean().optional().catch(undefined);

export const SectionKeySchema = z.enum(SECTION_KEYS);

export const BulletSchema = z.object({ id, text: text(LIMITS.bullet), hidden: hiddenFlag });

export const LinkSchema = z.object({ id, label: text(LIMITS.label), url: text(LIMITS.url) });

export const BasicsSchema = z.object({
  name: text(LIMITS.text),
  headline: text(LIMITS.text),
  email: text(LIMITS.email),
  phone: text(LIMITS.phone),
  location: text(LIMITS.text),
  links: z.array(LinkSchema).max(LIMITS.links),
});

export const ExperienceSchema = z.object({
  id,
  company: text(LIMITS.text),
  title: text(LIMITS.text),
  location: text(LIMITS.text),
  startDate: text(LIMITS.date),
  endDate: text(LIMITS.date),
  bullets: z.array(BulletSchema).max(LIMITS.experienceBullets),
  hidden: hiddenFlag,
});

export const EducationSchema = z.object({
  id,
  school: text(LIMITS.text),
  degree: text(LIMITS.text),
  field: text(LIMITS.text),
  location: text(LIMITS.text),
  startDate: text(LIMITS.date),
  endDate: text(LIMITS.date),
  bullets: z.array(BulletSchema).max(LIMITS.educationBullets),
  hidden: hiddenFlag,
});

export const ProjectSchema = z.object({
  id,
  name: text(LIMITS.text),
  link: text(LIMITS.url),
  startDate: text(LIMITS.date).optional(),
  endDate: text(LIMITS.date).optional(),
  tech: text(LIMITS.tech).optional(),
  bullets: z.array(BulletSchema).max(LIMITS.projectBullets),
  hidden: hiddenFlag,
});

export const SkillGroupSchema = z.object({
  id,
  label: text(LIMITS.label),
  items: z.array(text(LIMITS.item)).max(LIMITS.skillItems),
  hidden: hiddenFlag,
});

export const CertificationSchema = z.object({
  id,
  name: text(LIMITS.text),
  issuer: text(LIMITS.text),
  date: text(LIMITS.date),
  hidden: hiddenFlag,
});

export const ExtraKindSchema = z.enum(EXTRA_KINDS);

export const ExtraItemSchema = z.object({
  id,
  title: text(LIMITS.text),
  subtitle: text(LIMITS.text),
  date: text(LIMITS.date),
  detail: text(LIMITS.extraDetail),
  bullets: z.array(BulletSchema).max(LIMITS.extraBullets),
  hidden: hiddenFlag,
});

export const ExtraSectionSchema = z.object({
  id,
  kind: ExtraKindSchema.catch("custom"),
  title: text(LIMITS.extraTitle),
  items: z.array(ExtraItemSchema).max(MAX_EXTRA_ITEMS),
  hidden: hiddenFlag,
});

const sectionTitleField = text(MAX_SECTION_TITLE_CHARS).optional().catch(undefined);

export const SectionTitlesSchema = z.object({
  summary: sectionTitleField,
  experience: sectionTitleField,
  projects: sectionTitleField,
  education: sectionTitleField,
  skills: sectionTitleField,
  certifications: sectionTitleField,
} satisfies Record<SectionKey, typeof sectionTitleField>);

export const ResumeDesignSchema = z.object({
  accent: z.enum(DESIGN_ACCENTS).optional().catch(undefined),
  font: z.enum(DESIGN_FONTS).optional().catch(undefined),
  density: z.enum(DESIGN_DENSITIES).optional().catch(undefined),
});

function knownSectionKeys(value: unknown): SectionKey[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const keys = value.filter(
    (key: unknown): key is SectionKey => SectionKeySchema.safeParse(key).success,
  );
  return [...new Set(keys)];
}

export const SavedRequirementSchema = z.object({
  text: text(SAVED_REQUIREMENT_LIMITS.textChars),
  importance: z.enum(["must", "nice"]).catch("nice"),
  terms: z
    .array(text(SAVED_REQUIREMENT_LIMITS.termChars))
    .max(SAVED_REQUIREMENT_LIMITS.terms)
    .catch([]),
});

export const TailorMetaSchema = z.object({
  baseResumeId: id,
  jobTitle: text(200),
  company: text(200),
  keywords: z.array(text(100)).max(60),
  createdAt: z.number(),
  coverLetter: text(COVER_LETTER_CHARS).optional(),
  jobText: text(JOB_TEXT_CHARS).optional(),
  jobUrl: text(2_048).optional(),
  requirements: z.array(SavedRequirementSchema).max(MAX_SAVED_REQUIREMENTS).optional(),
  jobId: z.uuid().optional().catch(undefined),
});

export const ResumeSourceSchema = z.enum(["import", "scratch", "sample", "tailored"]);

export const TemplateIdSchema = z.enum(TEMPLATE_IDS);

export const ResumeSchema = z.object({
  id,
  version: z.literal(1),
  title: text(LIMITS.text),
  basics: BasicsSchema,
  summary: text(LIMITS.summary),
  experience: z.array(ExperienceSchema).max(LIMITS.experience),
  education: z.array(EducationSchema).max(LIMITS.education),
  projects: z.array(ProjectSchema).max(LIMITS.projects),
  skills: z.array(SkillGroupSchema).max(LIMITS.skillGroups),
  certifications: z.array(CertificationSchema).max(LIMITS.certifications),
  sectionOrder: z.array(SectionKeySchema).max(SECTION_KEYS.length),
  source: ResumeSourceSchema,
  tailor: TailorMetaSchema.nullable(),
  template: TemplateIdSchema.default(DEFAULT_TEMPLATE).catch(DEFAULT_TEMPLATE).optional(),
  extras: z.array(ExtraSectionSchema).max(MAX_EXTRA_SECTIONS).default([]).optional(),
  sectionTitles: SectionTitlesSchema.optional().catch(undefined),
  hiddenSections: z
    .array(SectionKeySchema)
    .max(SECTION_KEYS.length)
    .optional()
    .catch((ctx) => knownSectionKeys(ctx.value)),
  design: ResumeDesignSchema.optional().catch(undefined),
  // The language the resume is written in; absent means detect it from the text.
  lang: z.enum(CONTENT_LANGS).optional().catch(undefined),
  createdAt: z.number(),
  updatedAt: z.number(),
});
