import { z } from "zod";
import { isCountryCode } from "@/features/eligibility/lib/places";
import { CONTENT_LANGS } from "@/i18n/languages";
import {
  ASKED_APPLIED_ANSWERS,
  DEFAULT_FILTERS,
  JOB_PAGE_SIZE,
  LEVELS,
  LOOKING_FOR_LIMITS,
  MATCH_FEATURES,
  MATCH_PROFILE_LIMITS,
  MAX_JOB_PAGE,
  NEAR_KM,
  NOT_FIT_REASONS,
  OCCUPATION_CODE,
  PLACE_GROUPS,
  ROLE_FAMILIES,
  SENIORITIES,
  WORK_MODES,
  type PlaceChoice,
} from "../types";

export const MatchProfileSchema = z.object({
  skills: z.array(z.string().max(60)).max(MATCH_PROFILE_LIMITS.skills),
  titles: z
    .array(z.string().trim().max(MATCH_PROFILE_LIMITS.titleChars))
    .max(MATCH_PROFILE_LIMITS.titles),
  years: z.number().min(0).max(70).nullable(),
});

const PLACE_CHOICE = z
  .string()
  .max(24)
  .refine(
    (value) =>
      value === "anywhere" ||
      (value.startsWith("c:") && isCountryCode(value.slice(2))) ||
      (value.startsWith("g:") && (PLACE_GROUPS as readonly string[]).includes(value.slice(2))),
    "Pick a place from the list.",
  )
  .transform((value) => value as PlaceChoice);

const OccupationCodeSchema = z.string().regex(OCCUPATION_CODE);

// The post languages a list keeps (job-langs.ts).
const JobLangsSchema = z.array(z.enum(CONTENT_LANGS)).min(1).max(CONTENT_LANGS.length);

export const LookingForSchema = z.object({
  title: z.string().trim().max(LOOKING_FOR_LIMITS.titleChars),
  family: z.enum(ROLE_FAMILIES).nullable(),
  occupation: OccupationCodeSchema.nullable().default(null),
  level: z.enum(SENIORITIES).nullable(),
  place: PLACE_CHOICE,
  remote: z.boolean(),
  langs: JobLangsSchema.optional(),
});

export const LookingForChoiceSchema = z.object({
  role: z
    .object({
      title: z.string().trim().max(LOOKING_FOR_LIMITS.titleChars),
      family: z.enum(ROLE_FAMILIES).nullable(),
      occupation: OccupationCodeSchema.nullable().default(null),
    })
    .nullable(),
  level: z.enum(SENIORITIES).nullable(),
  place: PLACE_CHOICE.nullable(),
  remote: z.boolean(),
  // Null goes back to the default for the app's language; left out keeps what is saved.
  langs: JobLangsSchema.nullable().optional(),
});

// ~1 km: a point from the browser is rounded before it leaves, and again here; it is never stored.
const roundPoint = (value: number) => Math.round(value * 100) / 100;

// In a city (a GeoNames id), or within `km` of it or of the person's own rounded point.
const NearSchema = z
  .object({
    city: z.number().int().positive().max(2_147_483_647).nullable().default(null),
    lat: z.number().min(-90).max(90).transform(roundPoint).nullable().default(null),
    lng: z.number().min(-180).max(180).transform(roundPoint).nullable().default(null),
    km: z
      .literal([...NEAR_KM])
      .nullable()
      .default(null),
  })
  .refine((near) => near.city !== null || (near.lat !== null && near.lng !== null), {
    message: "Pick a city or use your location.",
  })
  .refine((near) => near.city !== null || near.km !== null, {
    message: "Pick how far from you.",
  });

// A state, province or nation by its GeoNames codes ("US" and "CA", "IN" and "19").
const AreaSchema = z.object({
  country: z.string().regex(/^[A-Z]{2}$/),
  admin: z.string().regex(/^[A-Za-z0-9]{1,20}$/),
});

export const JobFiltersSchema = z.object({
  q: z.string().trim().max(100).default(""),
  remote: z.boolean().default(false),
  place: z.string().trim().max(60).default(""),
  role: z.enum(ROLE_FAMILIES).nullable().default(null),
  level: z.enum(LEVELS).nullable().default(null),
  postedWithin: z
    .union([z.literal(7), z.literal(30)])
    .nullable()
    .default(null),
  eligibleOnly: z.boolean().default(false),
  workMode: z.enum(WORK_MODES).nullable().default(null),
  hiring: z.boolean().default(false),
  startup: z.boolean().default(false),
  near: NearSchema.nullable().default(null),
  area: AreaSchema.nullable().default(null),
});

export const JobMatchesRequestSchema = z.object({
  view: z.enum(["matches", "saved"]).default("matches"),
  profile: MatchProfileSchema,
  filters: JobFiltersSchema.default(DEFAULT_FILTERS),
  page: z.number().int().min(1).max(MAX_JOB_PAGE).default(1),
  deviceTimeZone: z.string().max(64).default(""),
  lookingFor: LookingForSchema.nullable().default(null),
});

// A signed-out visitor's first matches (/api/jobs/guest): the derived signals and a country, never the resume.
export const GuestJobsRequestSchema = z.object({
  profile: MatchProfileSchema,
  place: PLACE_CHOICE,
  deviceTimeZone: z.string().max(64).default(""),
});

// What the map reads: the list's own inputs, without a page.
export const JobMapRequestSchema = JobMatchesRequestSchema.omit({ view: true, page: true });

// Ids and labels only: never resume text.
export const MatchActionSchema = z
  .object({
    kind: z.enum(["open", "save", "tailor", "applied", "not_fit", "asked_applied"]),
    jobId: z.uuid(),
    requestId: z.uuid().nullable().default(null),
    position: z
      .number()
      .int()
      .min(1)
      .max(MAX_JOB_PAGE * JOB_PAGE_SIZE)
      .nullable()
      .default(null),
    label: z.enum(["strong", "good", "stretch"]).nullable().default(null),
    variant: z
      .string()
      .regex(/^[a-z0-9-]{1,40}$/)
      .default("unknown"),
    resumeHash: z
      .string()
      .regex(/^[A-Za-z0-9_-]{8,64}$/)
      .nullable()
      .default(null),
    reason: z.enum(NOT_FIT_REASONS).nullable().default(null),
    answer: z.enum(ASKED_APPLIED_ANSWERS).nullable().default(null),
  })
  .refine((event) => (event.kind === "not_fit") === (event.reason !== null), {
    message: "A reason goes with “not a fit” and nothing else",
  })
  .refine((event) => (event.kind === "asked_applied") === (event.answer !== null), {
    message: "An answer goes with “did you apply?” and nothing else",
  });

// The page a prefetch loaded, logged once the Jobs tab shows it.
export const ImpressionBatchSchema = z.object({
  kind: z.literal("impressions"),
  requestId: z.uuid(),
  variant: z.string().regex(/^[a-z0-9-]{1,40}$/),
  resumeHash: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/),
  jobs: z
    .array(
      z.object({
        jobId: z.uuid(),
        position: z
          .number()
          .int()
          .min(1)
          .max(MAX_JOB_PAGE * JOB_PAGE_SIZE),
        label: z.enum(["strong", "good", "stretch"]).nullable(),
        features: z.array(z.number().min(0).max(1)).max(MATCH_FEATURES).nullable().default(null),
      }),
    )
    .min(1)
    .max(JOB_PAGE_SIZE),
});
