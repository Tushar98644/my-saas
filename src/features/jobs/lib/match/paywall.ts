// Gated where data leaves the server (API routes, page HTML), never in the client.
import { asPlan, hasProTools, type StoredPlan } from "@/config/plans";
import type { JobSourceId } from "../types";

// Remote OK's terms ask for a followed link back, so its jobs keep their link for everyone.
const LINK_REQUIRED: ReadonlySet<JobSourceId> = new Set<JobSourceId>(["remoteok"]);

export const OPENING_CHARS = 170;
// A line this short with no full stop is a title ("About the role"), which says nothing about the job.
const TITLE_CHARS = 48;

export function seesFullJobs(user: { plan: StoredPlan } | null | undefined): boolean {
  return user != null && hasProTools(asPlan(user.plan));
}

export function linkRequired(source: JobSourceId | undefined): boolean {
  return source !== undefined && LINK_REQUIRED.has(source);
}

export function openingLines(text: string): { text: string; cut: boolean } {
  const lines = text.split("\n").flatMap((line) => line.replace(/^[\s•*#-]+/, "").trim() || []);
  const isTitle = (line: string) => line.length <= TITLE_CHARS && !/[.!?]$/.test(line);
  const start = lines.findIndex((line) => !isTitle(line));
  const whole = lines.slice(Math.max(0, start)).join(" ").replace(/\s+/g, " ");
  if (whole.length <= OPENING_CHARS) return { text: whole, cut: start > 0 };
  const head = whole.slice(0, OPENING_CHARS + 1);
  const space = head.lastIndexOf(" ");
  const words = space > OPENING_CHARS / 2 ? head.slice(0, space) : head.slice(0, OPENING_CHARS);
  // A cut inside a word may leave half an emoji.
  return { text: `${words.replace(/[\s,;:.–\ud800-\udbff-]+$/, "")}…`, cut: true };
}

// "1" before the lines when there is more of the post, "0" when that is all of it.
export function keptOpening(post: string, excerpt = false): string {
  const { text, cut } = openingLines(post);
  const more = cut || excerpt;
  if (!text || (!more && !/[.!?。]/.test(text))) return "";
  return `${more ? 1 : 0}${text}`;
}

// Kept for a job that has no description at all.
export const NO_POST = "0";

export const openingOf = (kept: string | undefined): [text: string, cut: boolean] | undefined =>
  kept ? [kept.slice(1), kept.startsWith("1")] : undefined;

type Linked = { url: string; source?: JobSourceId };

// A job that names no source loses its link too.
export function lockJob<T extends Linked>(job: T): T {
  return linkRequired(job.source) ? job : { ...job, url: "" };
}

export function lockJobs<T extends Linked>(jobs: readonly T[]): T[] {
  return jobs.map(lockJob);
}
