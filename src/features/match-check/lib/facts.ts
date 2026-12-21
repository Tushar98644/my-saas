// What the score needs from the resume, the post and the file, read once.
import { fmt } from "@/i18n/format";
import type { CheckFixKey, RecruiterCheck } from "@/features/resume/lib/checks/types";
import { yearsOfExperience } from "@/features/jobs/lib/feed/profile";
import { resumeToText, visibleResume } from "@/features/resume/lib/ops";
import type { Resume } from "@/features/resume/lib/schema";
import { classifyHeading } from "@/features/resume/lib/sections";
import { degreeAsked, degreeFit, resumeDegree, yearsAsked, type DegreeLevel } from "./asks";
import type { MatchCheck } from "./check";
import { placeFit, postPlace, resumePlace, type ResumePlace } from "./place";
import type { PostRead } from "./post";
import type { FileCheckFact, ScoreFacts, TitleFact } from "./score";
import { postTitle, titleMatch } from "./title";

export type ResumeFacts = {
  titles: string[];
  years: number | null;
  degree: DegreeLevel | null;
  place: ResumePlace | null;
};

// The job's own fields, when it was read from a link.
export type JobFacts = { title?: string; location?: string };

const TOP_LINES = 6;

// The lines above a resume's first heading: name, headline, contacts.
export function topLines(resumeText: string): string[] {
  const lines: string[] = [];
  for (const raw of resumeText.split(/\r\n?|\n/)) {
    const line = raw.replace(/\s+/g, " ").trim();
    if (!line) continue;
    if (classifyHeading(line) || lines.length >= TOP_LINES) break;
    lines.push(line);
  }
  return lines;
}

export function resumeFacts(resume: Resume, now: number, text?: string): ResumeFacts {
  const shown = visibleResume(resume);
  const titles = [shown.basics.headline, ...shown.experience.map((job) => job.title)]
    .map((title) => title.trim())
    .filter(Boolean);
  const fullText = text ?? resumeToText(shown);
  return {
    titles,
    years: yearsOfExperience(shown, now),
    degree: resumeDegree(
      shown.education.map((school) => school.degree),
      fullText,
    ),
    place: resumePlace(shown.basics.location, text === undefined ? [] : topLines(text)),
  };
}

function titleFact(jobText: string, job: JobFacts, resume: ResumeFacts): TitleFact {
  const post = postTitle(jobText, job.title);
  if (!post) return { kind: "noPost" };
  if (resume.titles.length === 0) return { kind: "noResume", post };
  return { kind: "judged", post, ...titleMatch(post, resume.titles) };
}

export function scoreFacts(
  check: Pick<MatchCheck, "rows" | "sorted">,
  post: Pick<PostRead, "required">,
  jobText: string,
  resume: ResumeFacts,
  job: JobFacts = {},
  file: readonly FileCheckFact[] | null = null,
): ScoreFacts {
  const years = yearsAsked(post.required);
  const degree = degreeAsked(post.required);
  const where = postPlace(jobText, job.location);
  const fit = placeFit(where, resume.place);
  return {
    rows: check.rows,
    sorted: check.sorted,
    title: titleFact(jobText, job, resume),
    years: years
      ? resume.years === null
        ? { kind: "noDates", ask: years }
        : { kind: "judged", ask: years, have: resume.years }
      : null,
    degree: degree
      ? { ask: degree, fit: degreeFit(degree, resume.degree), have: resume.degree }
      : null,
    file,
    place:
      fit && where.text && resume.place ? { fit, post: where.text, mine: resume.place.text } : null,
  };
}

// The file checks that decide whether hiring software reads the file right; length and bullet style aren't among them.
const READABLE = new Set<RecruiterCheck["id"]>([
  "text-layer",
  "contact-email",
  "contact-phone",
  "contact-in-header",
  "sections",
  "columns",
  "tables",
  "text-boxes",
  "images",
  "icons",
  "dates",
]);

// `fixText` gives a check's fix in the reader's language; without it the check's own (English) words stay.
export function fileFacts(
  checks: readonly RecruiterCheck[],
  fixText: (check: RecruiterCheck) => string | null = (check) => check.fix,
): FileCheckFact[] {
  return checks
    .filter((check) => READABLE.has(check.id))
    .map((check) => ({ id: check.id, status: check.status, fix: fixText(check) }));
}

export type FileFixWords = Readonly<Record<CheckFixKey, string>>;

// A check's fix rebuilt from its copy in the reader's language (checks/text.ts does the same for whole checks).
export function fileFixText(fixes?: FileFixWords): (check: RecruiterCheck) => string | null {
  return (check) => {
    const key = check.copy?.fix;
    if (check.fix === null || !fixes || !key) return check.fix;
    const values: Record<string, string> = {};
    for (const [name, value] of Object.entries(check.copy?.params ?? {})) {
      if (typeof value === "string" || typeof value === "number") values[name] = String(value);
    }
    return fmt(fixes[key], values);
  };
}
