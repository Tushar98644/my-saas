import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  customType,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  pgView,
  primaryKey,
  real,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { LOCALES } from "@/i18n/config";
import { CONTENT_LANGS } from "@/i18n/languages";
import {
  APPLICATION_STAGES,
  APPLICATION_STATUSES,
  type StatusEvent,
} from "@/features/applications/lib/status";
import { WORK_REGIONS, WORK_RIGHTS } from "@/features/eligibility/lib/profile";
import type { JobSite } from "@/features/extension/lib/urls";
import { FEEDBACK_KINDS } from "@/features/feedback/lib/types";
import {
  ASKED_APPLIED_ANSWERS,
  JOB_SOURCES,
  MATCH_EVENT_KINDS,
  NOT_FIT_REASONS,
  ROLE_FAMILIES,
  SENIORITIES,
  type JobSnapshot,
} from "@/features/jobs/lib/types";
import type { Resume } from "@/features/resume/lib/schema";
import { COUNTRY_SOURCES, SETUP_STEP_OUTCOMES } from "@/features/onboarding/lib/types";
import { WRITING_KINDS } from "@/features/letters/lib/schema";

// Mirrors supabase/migrations (which own FKs and RLS): change both together.

const epochMs = (name: string) => bigint(name, { mode: "number" });

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey(),
    // Not unique: auth.users owns uniqueness, and a stale copy must never block a sign-in.
    email: text("email").notNull(),
    plan: text("plan", { enum: ["free", "pro", "max"] })
      .notNull()
      .default("free"),
    planStatus: text("plan_status"),
    planRenewsAt: epochMs("plan_renews_at"),
    // Old rows hold "max" and "year": asPlan and asInterval in src/config/plans.ts read them as Pro.
    planInterval: text("plan_interval", { enum: ["week", "2week", "month", "3month", "year"] }),
    // This and user_settings.trial_reminded_for are unused: dropping them needs a migration.
    trialEndsAt: epochMs("trial_ends_at"),
    planPeriodStartsAt: epochMs("plan_period_starts_at"),
    planPeriodEndsAt: epochMs("plan_period_ends_at"),
    billingCustomerId: text("billing_customer_id"),
    billingSubscriptionId: text("billing_subscription_id"),
    billingEventAt: epochMs("billing_event_at"),
    // Prepaid credit, spent only on a paid plan once the month's allowance is used.
    creditCents: integer("credit_cents").notNull().default(0),
    signupPath: text("signup_path"),
    signupReferrer: text("signup_referrer"),
    signupUtmSource: text("signup_utm_source"),
    signupUtmMedium: text("signup_utm_medium"),
    signupUtmCampaign: text("signup_utm_campaign"),
    signupRef: text("signup_ref"),
    createdAt: epochMs("created_at").notNull(),
    updatedAt: epochMs("updated_at").notNull(),
  },
  (t) => [
    index("users_email_idx").on(t.email),
    index("users_billing_customer_idx").on(t.billingCustomerId),
    index("users_billing_subscription_idx").on(t.billingSubscriptionId),
  ],
);

export const userSettings = pgTable(
  "user_settings",
  {
    userId: uuid("user_id").primaryKey(),
    updatedAt: epochMs("updated_at").notNull(),
    country: text("country").notNull().default(""),
    timeZone: text("time_zone").notNull().default(""),
    workUs: text("work_us", { enum: WORK_RIGHTS }),
    workUk: text("work_uk", { enum: WORK_RIGHTS }),
    workEu: text("work_eu", { enum: WORK_RIGHTS }),
    workCa: text("work_ca", { enum: WORK_RIGHTS }),
    fullTime: boolean("full_time").notNull().default(true),
    contract: boolean("contract").notNull().default(true),
    remoteOnly: boolean("remote_only").notNull().default(false),
    targetTitle: text("target_title"),
    targetFamily: text("target_family", { enum: ROLE_FAMILIES }),
    targetOccupation: text("target_occupation"),
    targetLevel: text("target_level", { enum: SENIORITIES }),
    targetPlace: text("target_place"),
    workUpdatedAt: epochMs("work_updated_at"),
    emailReminders: boolean("email_reminders").notNull().default(false),
    followUpDays: smallint("follow_up_days").notNull().default(7),
    jobEmails: boolean("job_emails").notNull().default(false),
    tipEmails: boolean("tip_emails").notNull().default(true),
    viewEmails: boolean("view_emails").notNull().default(false),
    setupStepAt: epochMs("setup_step_at"),
    setupStepOutcome: text("setup_step_outcome", { enum: SETUP_STEP_OUTCOMES }),
    checklistHiddenAt: epochMs("checklist_hidden_at"),
    setupDefaultsAt: epochMs("setup_defaults_at"),
    setupLookingForAt: epochMs("setup_looking_for_at"),
    countryGuess: text("country_guess"),
    countryGuessFrom: text("country_guess_from", { enum: COUNTRY_SOURCES }),
    regionGuess: text("region_guess", { enum: WORK_REGIONS }),
    careerEmails: boolean("career_emails").notNull().default(true),
    applyAnswers: jsonb("apply_answers").$type<Record<string, unknown>>(),
    applyAnswersAt: epochMs("apply_answers_at"),
    activeOn: date("active_on", { mode: "string" }),
    trialRemindedFor: epochMs("trial_reminded_for"),
    notices: jsonb("notices").$type<Record<string, number>>(),
    noticeSentAt: epochMs("notice_sent_at"),
    deletedResumes: jsonb("deleted_resumes").$type<Record<string, number>>(),
    locale: text("locale", { enum: LOCALES }),
    jobLangs: text("job_langs", { enum: CONTENT_LANGS }).array(),
    // Opt-in only: null until the account says yes.
    marketingOptInAt: epochMs("marketing_opt_in_at"),
    marketingOptInSource: text("marketing_opt_in_source", { enum: ["card", "account"] }),
    marketingPromptClosedAt: epochMs("marketing_prompt_closed_at"),
    marketingEmailedAt: epochMs("marketing_emailed_at"),
    marketingWeeklyFor: text("marketing_weekly_for"),
    campaignEmailed: text("campaign_emailed"),
  },
  (t) => [
    index("user_settings_notice_sent_idx")
      .on(t.noticeSentAt)
      .where(sql`notice_sent_at is not null`),
    index("user_settings_marketing_opt_in_idx")
      .on(t.marketingOptInAt)
      .where(sql`marketing_opt_in_at is not null`),
    index("user_settings_marketing_emailed_idx")
      .on(t.marketingEmailedAt)
      .where(sql`marketing_emailed_at is not null`),
  ],
);

export const meteredCalls = pgTable(
  "metered_calls",
  {
    userId: uuid("user_id").notNull(),
    kind: text("kind", { enum: ["result", "pass"] }).notNull(),
    key: text("key").notNull(),
    result: jsonb("result"),
    demo: boolean("demo").notNull().default(false),
    startedAt: epochMs("started_at"),
    usesLeft: smallint("uses_left"),
    expiresAt: epochMs("expires_at").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.kind, t.key] }),
    index("metered_calls_expires_idx").on(t.expiresAt),
  ],
);

export const CREDIT_KINDS = ["topup_checkout", "topup", "topup_back", "credit_spend"] as const;

// Handled event keys, who has paid by email hash (outlives accounts), and the credit ledger.
export const billingLog = pgTable(
  "billing_log",
  {
    kind: text("kind", { enum: ["event", "trial", "replacement", ...CREDIT_KINDS] }).notNull(),
    key: text("key").notNull(),
    userId: uuid("user_id"),
    ref: text("ref").notNull(),
    attempts: integer("attempts").notNull().default(0),
    at: epochMs("at").notNull(),
    doneAt: epochMs("done_at"),
    cents: integer("cents"),
  },
  (t) => [
    primaryKey({ columns: [t.kind, t.key] }),
    index("billing_log_user_idx")
      .on(t.userId)
      .where(sql`user_id is not null`),
    index("billing_log_events_idx")
      .on(t.at)
      .where(sql`kind = 'event'`),
    index("billing_log_pending_idx")
      .on(t.at)
      .where(sql`kind = 'replacement' and done_at is null`),
    index("billing_log_credit_idx")
      .on(t.at)
      .where(sql`kind in ('topup_checkout', 'credit_spend')`),
  ],
);

export const usage = pgTable(
  "usage",
  {
    subject: uuid("subject").notNull(),
    feature: text("feature").notNull(),
    period: text("period").notNull(),
    count: integer("count").notNull().default(0),
    bonus: integer("bonus").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.subject, t.feature, t.period] })],
);

export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").notNull(),
    windowStart: epochMs("window_start").notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.key, t.windowStart] }),
    index("rate_limits_window_idx").on(t.windowStart),
  ],
);

export const resumes = pgTable(
  "resumes",
  {
    userId: uuid("user_id").notNull(),
    id: text("id").notNull(),
    data: jsonb("data").$type<Resume>().notNull(),
    createdAt: epochMs("created_at").notNull(),
    updatedAt: epochMs("updated_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.id] })],
);

export const applications = pgTable(
  "applications",
  {
    id: uuid("id").primaryKey(),
    userId: uuid("user_id").notNull(),
    resumeId: text("resume_id"),
    resumeTitle: text("resume_title").notNull().default(""),
    company: text("company").notNull(),
    role: text("role").notNull().default(""),
    jobUrl: text("job_url").notNull().default(""),
    appliedAt: epochMs("applied_at").notNull(),
    status: text("status", { enum: APPLICATION_STATUSES }).notNull().default("applied"),
    stageReached: text("stage_reached", { enum: APPLICATION_STAGES }).notNull().default("applied"),
    statusChangedAt: epochMs("status_changed_at").notNull(),
    notes: text("notes").notNull().default(""),
    // Old interview prep packs, kept for users' data export.
    prep: jsonb("prep").$type<Record<string, unknown>>(),
    followUpAt: epochMs("follow_up_at"),
    jobId: uuid("job_id"),
    job: jsonb("job").$type<JobSnapshot>(),
    statusHistory: jsonb("status_history").$type<StatusEvent[]>().notNull().default([]),
    interviewAt: epochMs("interview_at"),
    // Minutes after midnight in interviewZone; null is a day with no time set.
    interviewTime: smallint("interview_time"),
    interviewZone: text("interview_zone"),
    createdAt: epochMs("created_at").notNull(),
    updatedAt: epochMs("updated_at").notNull(),
  },
  (t) => [
    index("applications_user_applied_idx").on(t.userId, t.appliedAt, t.id),
    index("applications_user_prep_idx")
      .on(t.userId)
      .where(sql`prep is not null`),
  ],
);

export const feedback = pgTable("feedback", {
  id: uuid("id").primaryKey(),
  userId: uuid("user_id"),
  kind: text("kind", { enum: FEEDBACK_KINDS }).notNull(),
  message: text("message").notNull(),
  pagePath: text("page_path"),
  createdAt: epochMs("created_at").notNull(),
});

const bytea = customType<{ data: Uint8Array }>({ dataType: () => "bytea" });
// int2vector[]: a scan casts an item to smallint[] without parsing text.
const skillLists = customType<{ data: string[]; driverData: string }>({
  dataType: () => "int2vector[]",
  toDriver: (lists) => `{${lists.map((list) => `"${list}"`).join(",")}}`,
});

// 4,096 buckets by the key's low 12 bits; times are minutes since 1970.
export const jobHistoryPacks = pgTable("job_history_packs", {
  bucket: smallint("bucket").primaryKey(),
  keys: bigint("keys", { mode: "number" }).array().notNull().default([]),
  listings: bigint("listings", { mode: "number" }).array().notNull().default([]),
  first: integer("first").array().notNull().default([]),
  last: integer("last").array().notNull().default([]),
  posts: smallint("posts").array().notNull().default([]),
});

export const companies = pgTable(
  "companies",
  {
    board: integer("board").notNull(),
    company: text("company").notNull(),
    name: text("name").notNull(),
    city: integer("city").notNull().default(0),
    roles: integer("roles").notNull(),
    remote: integer("remote").notNull().default(0),
    hybrid: integer("hybrid").notNull().default(0),
    // Minutes since 1970.
    newest: integer("newest").notNull(),
  },
  (t) => [primaryKey({ columns: [t.board, t.company] })],
);

// sum is an md5 of both, so the daily run reads only the shards its cached copy lacks.
export const companyPageShards = pgTable("company_page_shards", {
  shard: smallint("shard").primaryKey(),
  data: bytea("data").notNull(),
  sigs: bytea("sigs").notNull(),
  sum: text("sum").notNull(),
  builtAt: timestamp("built_at", { withTimezone: true, mode: "date" }).notNull(),
});

export const titles = pgTable(
  "titles",
  {
    id: bigint("id", { mode: "number" }).primaryKey(),
    text: text("text").notNull(),
    code: bytea("code"),
    occ: integer("occ"),
    sim: smallint("sim"),
    // Days since 1970.
    seen: integer("seen").notNull(),
  },
  (t) => [
    index("titles_waiting_idx")
      .on(t.seen)
      .where(sql`code is null`),
  ],
);

// Written only through packs.ts writeBoards.
export const jobPacks = pgTable(
  "job_packs",
  {
    board: integer("board").notNull(),
    part: smallint("part").notNull(),
    lo: bigint("lo", { mode: "number" }).notNull(),
    n: integer("n").notNull(),
    leads: smallint("leads").notNull().default(0),
    sig: integer("sig").notNull(),
    dirty: boolean("dirty").notNull().default(false),
    ids: bigint("ids", { mode: "number" }).array().notNull().default([]),
    dedupes: bigint("dedupes", { mode: "number" }).array().notNull().default([]),
    hashes: integer("hashes").array().notNull().default([]),
    posted: integer("posted").array().notNull().default([]),
    // flags | family << 14 | level << 19 | min_years << 22 | on-site << 27 | visa << 28 (hotFacts).
    facts: integer("facts").array().notNull().default([]),
    occ: integer("occ").array().notNull().default([]),
    city: integer("city").array().notNull().default([]),
    places: text("places").array().notNull().default([]),
    skills: skillLists("skills").notNull().default([]),
    company: text("company").array().notNull().default([]),
    location: text("location").array().notNull().default([]),
    search: text("search").array().notNull().default([]),
    copyCities: text("copy_cities").array().notNull().default([]),
    titleIds: bigint("title_ids", { mode: "number" }).array().notNull().default([]),
    expires: integer("expires").notNull().default(0),
    uncoded: smallint("uncoded").notNull().default(0),
    missed: smallint("missed").notNull().default(0),
    urlHashes: integer("url_hashes").array().notNull().default([]),
    cold: bytea("cold").notNull(),
  },
  (t) => [primaryKey({ columns: [t.board, t.part] })],
);

// The view in 20261218130000_job_packs.sql: oplaces is always "", and seen is posted.
export const packedJobs = pgView("packed_jobs", {
  board: integer("board").notNull(),
  id: bigint("id", { mode: "number" }).notNull(),
  dedupe: bigint("dedupe", { mode: "number" }).notNull(),
  hash: integer("hash").notNull(),
  posted: integer("posted").notNull(),
  seen: integer("seen").notNull(),
  occ: integer("occ").notNull(),
  city: integer("city").notNull(),
  family: smallint("family").notNull(),
  level: smallint("level").notNull(),
  minYears: smallint("min_years").notNull(),
  flags: integer("flags").notNull(),
  places: text("places").notNull(),
  oplaces: text("oplaces").notNull(),
  skills: smallint("skills").array().notNull(),
  company: text("company").notNull(),
  location: text("location").notNull(),
  search: text("search").notNull(),
  copyCities: text("copy_cities").notNull(),
}).existing();

export const jobWords = pgTable("job_words", {
  word: text("word").primaryKey(),
  docs: bytea("docs").notNull(),
});
export const jobWordsNext = pgTable("job_words_next", {
  word: text("word").primaryKey(),
  docs: bytea("docs").notNull(),
});

// Brotli bytes; old rows hold the post as text.
export const jobPosts = pgTable("job_posts", {
  id: bigint("id", { mode: "number" }).primaryKey(),
  br: bytea("br")
    .notNull()
    .default(sql`''::bytea`),
  text: text("text").notNull().default(""),
});

export const jobBoards = pgTable(
  "job_boards",
  {
    source: text("source", { enum: JOB_SOURCES }).notNull(),
    token: text("token").notNull(),
    id: integer("id")
      .notNull()
      .default(sql`nextval('public.job_boards_id_seq')`),
    company: text("company").notNull().default(""),
    urlTemplate: text("url_template").notNull().default(""),
    lastFetchedAt: epochMs("last_fetched_at"),
    lastStatus: text("last_status", { enum: ["ok", "not_found", "failed"] }),
    failures: integer("failures").notNull().default(0),
    openJobs: integer("open_jobs").notNull().default(0),
    startup: boolean("startup").notNull().default(false),
    yc: text("yc"),
  },
  (t) => [primaryKey({ columns: [t.source, t.token] })],
);

// A skill's small id in the match index never changes.
export const skills = pgTable("skills", {
  skill: text("skill").primaryKey(),
  sid: integer("sid").unique(),
  openJobs: integer("open_jobs").notNull().default(0),
  weight: real("weight"),
  updatedAt: epochMs("updated_at").notNull(),
});

export const jobFilesState = pgTable("job_files_state", {
  id: smallint("id").primaryKey().default(1),
  version: text("version").notNull(),
  jobs: integer("jobs").notNull().default(0),
  exportedAt: epochMs("exported_at").notNull(),
  servedAt: epochMs("served_at"),
});

export const jobCountsRow = pgTable("job_counts", {
  id: smallint("id").primaryKey().default(1),
  openJobs: integer("open_jobs").notNull(),
  matchable: integer("matchable").notNull(),
  checkedAt: epochMs("checked_at"),
  builtAt: epochMs("built_at").notNull(),
  rules: smallint("rules").notNull().default(0),
});

export const matchCache = pgTable(
  "match_cache",
  {
    userId: uuid("user_id").notNull(),
    key: text("key").notNull(),
    value: jsonb("value").notNull(),
    createdAt: epochMs("created_at").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.key] }),
    index("match_cache_created_idx").on(t.createdAt),
  ],
);

export const companyVisa = pgTable("company_visa", {
  companyKey: text("company_key").primaryKey(),
  ukName: text("uk_name"),
  h1bYear: smallint("h1b_year"),
  h1bApprovals: integer("h1b_approvals"),
  usName: text("us_name"),
  checkedAt: epochMs("checked_at").notNull(),
});

// Never holds the resume or contact details.
export const matchEvents = pgTable(
  "match_events",
  {
    id: uuid("id").primaryKey(),
    userId: uuid("user_id").notNull(),
    requestId: uuid("request_id"),
    kind: text("kind", { enum: MATCH_EVENT_KINDS }).notNull(),
    jobId: uuid("job_id").notNull(),
    position: integer("position"),
    label: text("label", { enum: ["strong", "good", "stretch"] }),
    variant: text("variant").notNull(),
    resumeHash: text("resume_hash"),
    reason: text("reason", { enum: NOT_FIT_REASONS }),
    answer: text("answer", { enum: ASKED_APPLIED_ANSWERS }),
    features: bytea("features"),
    createdAt: epochMs("created_at").notNull(),
  },
  (t) => [
    index("match_events_created_idx").on(t.createdAt),
    index("match_events_user_idx").on(t.userId, t.createdAt),
    index("match_events_passed_idx")
      .on(t.userId, t.createdAt)
      .where(sql`${t.kind} = 'not_fit'`),
  ],
);

export const savedJobs = pgTable(
  "saved_jobs",
  {
    userId: uuid("user_id").notNull(),
    jobId: uuid("job_id").notNull(),
    savedAt: epochMs("saved_at").notNull(),
    job: jsonb("job").$type<JobSnapshot>(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.jobId] }),
    index("saved_jobs_user_saved_idx").on(t.userId, t.savedAt),
  ],
);

export const writings = pgTable(
  "writings",
  {
    id: uuid("id").primaryKey(),
    userId: uuid("user_id").notNull(),
    kind: text("kind", { enum: WRITING_KINDS }).notNull(),
    resumeId: text("resume_id"),
    resumeTitle: text("resume_title").notNull().default(""),
    company: text("company").notNull().default(""),
    role: text("role").notNull().default(""),
    jobUrl: text("job_url").notNull().default(""),
    body: text("body").notNull(),
    warnings: jsonb("warnings").$type<string[]>().notNull().default([]),
    demo: boolean("demo").notNull().default(false),
    applicationId: uuid("application_id"),
    createdAt: epochMs("created_at").notNull(),
    updatedAt: epochMs("updated_at").notNull(),
  },
  (t) => [index("writings_user_created_idx").on(t.userId, t.createdAt, t.id)],
);

export const extensionTokens = pgTable(
  "extension_tokens",
  {
    id: uuid("id").primaryKey(),
    userId: uuid("user_id").notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    scope: text("scope", { enum: ["extension"] })
      .notNull()
      .default("extension"),
    createdAt: epochMs("created_at").notNull(),
    lastUsedAt: epochMs("last_used_at").notNull(),
    expiresAt: epochMs("expires_at").notNull(),
  },
  (t) => [
    index("extension_tokens_user_idx").on(t.userId, t.createdAt),
    index("extension_tokens_expires_idx").on(t.expiresAt),
  ],
);

export const savedPosts = pgTable(
  "saved_posts",
  {
    id: uuid("id").primaryKey(),
    userId: uuid("user_id").notNull(),
    url: text("url").notNull(),
    urlKey: text("url_key").notNull(),
    site: text("site").$type<JobSite>().notNull().default("other"),
    title: text("title").notNull().default(""),
    company: text("company").notNull().default(""),
    location: text("location").notNull().default(""),
    post: text("post").notNull().default(""),
    savedAt: epochMs("saved_at").notNull(),
    updatedAt: epochMs("updated_at").notNull(),
  },
  (t) => [
    unique("saved_posts_user_id_url_key_key").on(t.userId, t.urlKey),
    index("saved_posts_user_saved_idx").on(t.userId, t.savedAt),
  ],
);

// Double opt-in: nothing but the confirmation goes out until confirmed_at is set.
export const companyAlerts = pgTable(
  "company_alerts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    company: text("company").notNull(),
    locale: text("locale").notNull(),
    token: text("token").notNull(),
    createdAt: epochMs("created_at").notNull(),
    confirmedAt: epochMs("confirmed_at"),
    sentAt: epochMs("sent_at"),
  },
  (t) => [
    unique("company_alerts_email_company_key").on(t.email, t.company),
    unique("company_alerts_token_key").on(t.token),
    index("company_alerts_confirmed_idx")
      .on(t.email)
      .where(sql`confirmed_at is not null`),
  ],
);

export type UserRow = typeof users.$inferSelect;
