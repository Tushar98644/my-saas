// The jobs paywall (owner, 2026-12-19): searching and reading the job descriptions are free; Pro members get every
// apply link. Guests and Free accounts get each job with its link emptied (url ""). Gated where data leaves the server (API routes, page HTML), never in the client.
import { asPlan, hasProTools, type StoredPlan } from "@/config/plans";
import { SOURCE_INFO } from "./sources";
import type { JobSourceId } from "./types";

// Remote OK's terms ask every listing to link back to its Remote OK page with a followed link, so its jobs keep
// their link for everyone (docs/job-sources.md).
const LINK_REQUIRED: ReadonlySet<JobSourceId> = new Set<JobSourceId>(["remoteok"]);

// About a short paragraph or two: enough to tell whether the job is worth a look.
export const EXCERPT_CHARS = 600;
const MIN_CUT = 280;

export function seesFullJobs(user: { plan: StoredPlan } | null | undefined): boolean {
  return user != null && hasProTools(asPlan(user.plan));
}

export function linkRequired(source: JobSourceId | undefined): boolean {
  return source !== undefined && LINK_REQUIRED.has(source);
}

// What a signed-out visitor reads of a post: all of it where the source lets posts be shown again
// (SOURCE_INFO.republish, docs/job-sources.md), its opening elsewhere; `cut` says the rest takes a free sign-in.
export function guestPost(source: JobSourceId, text: string): { text: string; cut: boolean } {
  const whole = text.trim();
  const shown = SOURCE_INFO[source].republish ? whole : excerpt(whole);
  return { text: shown, cut: shown !== whole };
}

type Linked = { url: string; source?: JobSourceId };

// The job without its link, unless its source's terms need the link shown (a job that names no source loses it).
export function lockJob<T extends Linked>(job: T): T {
  return linkRequired(job.source) ? job : { ...job, url: "" };
}

export function lockJobs<T extends Linked>(jobs: readonly T[]): T[] {
  return jobs.map(lockJob);
}

// The text's opening, cut at a paragraph, then a sentence, then a word, with an ellipsis when anything is cut.
export function excerpt(text: string, max = EXCERPT_CHARS): string {
  const clean = text.trim();
  if (clean.length <= max) return clean;
  const head = clean.slice(0, max);
  const paragraph = head.lastIndexOf("\n\n");
  if (paragraph >= MIN_CUT) return `${head.slice(0, paragraph).trimEnd()}\n\n…`;
  const sentence = Math.max(head.lastIndexOf(". "), head.lastIndexOf(".\n"));
  if (sentence >= MIN_CUT) return `${head.slice(0, sentence + 1)} …`;
  const space = head.lastIndexOf(" ");
  return `${(space >= MIN_CUT ? head.slice(0, space) : head).trimEnd()}…`;
}
