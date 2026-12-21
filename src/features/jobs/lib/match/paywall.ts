// The jobs paywall (owner, 2026-12-20): searching is free, and so is the first two lines of each description; a free
// account reads the whole description; Pro members get every apply link. Guests and Free accounts get each job with its
// link emptied (url ""), and guests its post cut (openingLines). Gated where data leaves the server (API routes, page HTML), never in the client.
import { asPlan, hasProTools, type StoredPlan } from "@/config/plans";
import type { JobSourceId } from "../types";

// Remote OK's terms ask every listing to link back to its Remote OK page with a followed link, so its jobs keep
// their link for everyone (docs/job-sources.md).
const LINK_REQUIRED: ReadonlySet<JobSourceId> = new Set<JobSourceId>(["remoteok"]);

// About two lines in the open job's panel.
export const OPENING_CHARS = 170;
// A line this short with no full stop is a title ("About the role"), which says nothing about the job.
const TITLE_CHARS = 48;

export function seesFullJobs(user: { plan: StoredPlan } | null | undefined): boolean {
  return user != null && hasProTools(asPlan(user.plan));
}

export function linkRequired(source: JobSourceId | undefined): boolean {
  return source !== undefined && LINK_REQUIRED.has(source);
}

// What a signed-out visitor reads of a post: its first lines as one run of text, from where it starts to say something,
// cut at a word. `cut`: there is more, signed in.
export function openingLines(text: string): { text: string; cut: boolean } {
  const lines = text.split("\n").flatMap((line) => line.replace(/^[\s•*#-]+/, "").trim() || []);
  const isTitle = (line: string) => line.length <= TITLE_CHARS && !/[.!?]$/.test(line);
  const start = lines.findIndex((line) => !isTitle(line));
  const whole = lines.slice(Math.max(0, start)).join(" ").replace(/\s+/g, " ");
  if (whole.length <= OPENING_CHARS) return { text: whole, cut: start > 0 };
  const head = whole.slice(0, OPENING_CHARS + 1);
  const space = head.lastIndexOf(" ");
  const words = space > OPENING_CHARS / 2 ? head.slice(0, space) : head.slice(0, OPENING_CHARS);
  return { text: `${words.replace(/[\s,;:.–-]+$/, "")}…`, cut: true };
}

type Linked = { url: string; source?: JobSourceId };

// The job without its link, unless its source's terms need the link shown (a job that names no source loses it).
export function lockJob<T extends Linked>(job: T): T {
  return linkRequired(job.source) ? job : { ...job, url: "" };
}

export function lockJobs<T extends Linked>(jobs: readonly T[]): T[] {
  return jobs.map(lockJob);
}
