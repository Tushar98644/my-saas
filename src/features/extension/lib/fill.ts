import { and, desc, eq, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db/client";
import { resumes } from "@/db/schema";
import { part, selecting, together, type RowsOf } from "@/db/together";
import { settingsPart } from "@/features/account/lib/settings";
import { MAX_RESUMES_PER_USER } from "@/config/plans";
import type { AccountId } from "@/features/auth/lib/session";
import type { SessionUser } from "@/features/auth/lib/types";
import { workProfileOf } from "@/features/eligibility/lib/records";
import { resumeTitle, suggestedFileName, visibleResume } from "@/features/resume/lib/ops";
import type { Resume } from "@/features/resume/lib/schema";
import { ResumeSchema } from "@/features/resume/lib/validation";
import { parseDate } from "@/features/resume/lib/sendcheck/dates";
import { answersOf, answersPart } from "./answer-records";
import { withWorkProfile } from "./answers";
import type { FillContact, FillDate, FillJob, FillProfile, FillSchool } from "./types";
import { canonicalJobUrl } from "./urls";

const MAX_JOBS = 10;
const MAX_SCHOOLS = 5;
const DESCRIPTION_CHARS = 2_000;

const resumesOf = (id: AccountId, which?: SQL) => and(eq(resumes.userId, id), which);

// One of the account's resumes, for the statement that reads the account; no row without an id.
export const resumePart = (id: AccountId, resumeId: string | null | undefined) =>
  part({ data: resumes.data }, (row) =>
    selecting
      .select(row)
      .from(resumes)
      .where(resumesOf(id, resumeId ? eq(resumes.id, resumeId) : sql`false`))
      .limit(1),
  );

export function resumeOf([row]: readonly { data: unknown }[]): Resume | null {
  const read = row ? ResumeSchema.safeParse(row.data) : null;
  return read?.success ? read.data : null;
}

// What readFillProfile chooses from, for the statement that reads the account.
export const fillReads = (picked: string | null, url: string | null) => (id: AccountId) => {
  const wanted = url !== null && canonicalJobUrl(url) !== null;
  const newest = [desc(resumes.updatedAt), desc(resumes.id)];
  const jobUrl = sql<string | null>`${resumes.data}->'tailor'->>'jobUrl'`;
  return {
    settings: settingsPart(id),
    saved: answersPart(id),
    picked: resumePart(id, picked),
    base: part({ data: resumes.data }, (row) =>
      selecting
        .select(row)
        .from(resumes)
        .where(
          resumesOf(id, sql`coalesce(${resumes.data}->'tailor', 'null'::jsonb) = 'null'::jsonb`),
        )
        .orderBy(...newest)
        .limit(1),
    ),
    tailored: part({ id: resumes.id, jobUrl }, (row) =>
      selecting
        .select(row)
        .from(resumes)
        .where(resumesOf(id, wanted ? sql`coalesce(${jobUrl}, '') <> ''` : sql`false`))
        .orderBy(...newest)
        .limit(MAX_RESUMES_PER_USER),
    ),
  };
};

type FillRows = RowsOf<ReturnType<ReturnType<typeof fillReads>>>;

type ResumeChoice = { resume: Resume; tailored: boolean };

// The newest copy tailored for this job link, so the form gets what was written for it; else the resume picked in the
// badge, else the newest.
async function resumeToSend(
  userId: string,
  url: string | null,
  rows: FillRows,
): Promise<ResumeChoice | null> {
  const want = url && canonicalJobUrl(url);
  const copy =
    want && rows.tailored.find((row) => row.jobUrl && canonicalJobUrl(row.jobUrl) === want);
  if (copy) {
    const { found } = await together(await getDb(), { found: resumePart(userId, copy.id) });
    const resume = resumeOf(found);
    if (resume) return { resume, tailored: true };
  }
  const chosen = resumeOf(rows.picked);
  if (chosen) return { resume: chosen, tailored: chosen.tailor !== null };
  const resume = resumeOf(rows.base);
  return resume ? { resume, tailored: false } : null;
}

function fillDate(raw: string): FillDate | null {
  const parsed = parseDate(raw);
  if (parsed === null || parsed === "present") return null;
  const year = Math.floor(parsed.earliest / 12);
  const whole = parsed.earliest % 12 === 0 && parsed.latest === parsed.earliest + 11;
  return { year, month: whole ? null : (parsed.earliest % 12) + 1 };
}

const isPresent = (raw: string) => raw.trim() === "" || parseDate(raw) === "present";

function splitName(name: string): { firstName: string; lastName: string } {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return { firstName: parts[0] ?? "", lastName: "" };
  return { firstName: parts[0]!, lastName: parts.slice(1).join(" ") };
}

function linkKind(
  url: string,
): keyof Pick<FillContact, "linkedin" | "github" | "twitter" | "website"> {
  const host = (() => {
    try {
      return new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`).hostname.toLowerCase();
    } catch {
      return "";
    }
  })();
  if (host.endsWith("linkedin.com")) return "linkedin";
  if (host.endsWith("github.com")) return "github";
  if (host.endsWith("twitter.com") || host === "x.com" || host.endsWith(".x.com")) return "twitter";
  return "website";
}

const withScheme = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);

function contactOf(resume: Resume, accountEmail: string, country: string): FillContact {
  const { basics } = resume;
  const links: Record<"linkedin" | "github" | "twitter" | "website", string[]> = {
    linkedin: [],
    github: [],
    twitter: [],
    website: [],
  };
  for (const link of basics.links) {
    const url = link.url.trim();
    if (url) links[linkKind(url)].push(withScheme(url));
  }
  return {
    ...splitName(basics.name),
    fullName: basics.name.trim(),
    email: basics.email.trim() || accountEmail,
    phone: basics.phone.trim(),
    location: basics.location.trim(),
    city: basics.location.split(",")[0]?.trim() ?? "",
    country,
    linkedin: links.linkedin[0] ?? "",
    github: links.github[0] ?? "",
    twitter: links.twitter[0] ?? "",
    // A portfolio is the person's own site; any second site is the "other website".
    portfolio: links.website[0] ?? "",
    website: links.website[1] ?? links.website[0] ?? "",
  };
}

function jobsOf(resume: Resume): FillJob[] {
  return resume.experience.slice(0, MAX_JOBS).map((job) => ({
    company: job.company.trim(),
    title: job.title.trim(),
    location: job.location.trim(),
    start: fillDate(job.startDate),
    end: isPresent(job.endDate) ? null : fillDate(job.endDate),
    current: isPresent(job.endDate),
    description: job.bullets
      .map((bullet) => bullet.text.trim())
      .filter(Boolean)
      .map((text) => `- ${text}`)
      .join("\n")
      .slice(0, DESCRIPTION_CHARS),
  }));
}

function schoolsOf(resume: Resume): FillSchool[] {
  return resume.education.slice(0, MAX_SCHOOLS).map((school) => ({
    school: school.school.trim(),
    degree: school.degree.trim(),
    field: school.field.trim(),
    start: fillDate(school.startDate),
    end: fillDate(school.endDate),
  }));
}

export async function readFillProfile(
  user: SessionUser,
  url: string | null,
  rows: FillRows,
): Promise<FillProfile | null> {
  const choice = await resumeToSend(user.id, url, rows);
  const work = workProfileOf(rows.settings[0] ?? null);
  const saved = answersOf(rows.saved[0]);
  if (!choice) return null;
  // Hidden lines and sections stay out of forms, as they stay out of the PDF.
  const resume = visibleResume(choice.resume);
  const profile = work.updatedAt === null ? null : work.profile;
  const jobs = jobsOf(resume).filter((job) => job.company || job.title);
  const current = jobs.find((job) => job.current) ?? jobs[0] ?? null;
  return {
    resume: {
      id: choice.resume.id,
      title: resumeTitle(choice.resume),
      tailored: choice.tailored,
      fileName: suggestedFileName(choice.resume),
    },
    contact: contactOf(resume, user.email, profile?.country ?? ""),
    current: current ? { company: current.company, title: current.title } : null,
    work: jobs,
    education: schoolsOf(resume).filter((school) => school.school),
    summary: resume.summary.trim(),
    answers: withWorkProfile(saved, profile),
    saved,
  };
}
