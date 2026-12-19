import type { Seniority } from "@/lib/job-feed/types";
import type { BoardJob } from "./types";

// Plain lines about a job's past and pay, from what the board knows (never guessed).

// The board's copy is English for now: "Sep 4", in UTC as the dates are stored.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (iso: string) => {
  const date = new Date(iso);
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`;
};

// "Posted 3 times since Sep 4", or "Open since Jul 2".
export function historyText(history: NonNullable<BoardJob["history"]>): string {
  return history.posts >= 2
    ? `Posted ${history.posts} times since ${day(history.since)}`
    : `Open since ${day(history.since)}`;
}

const LEVEL_WORD: Record<Seniority, string> = {
  intern: "intern",
  junior: "junior",
  mid: "mid-level",
  senior: "senior",
  lead: "lead",
  director: "director",
};

const lowerFirst = (text: string) =>
  /^[A-Z][a-z]/.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text;

// Within this many percent either way, the pay is "about the usual".
export const USUAL_NEAR = 5;

// "About 12% above the usual pay for senior software developer jobs".
export function usualText(usual: NonNullable<BoardJob["usual"]>, level: Seniority | null): string {
  const who = `${level ? `${LEVEL_WORD[level]} ` : ""}${lowerFirst(usual.role)} jobs`;
  if (Math.abs(usual.pct) < USUAL_NEAR) return `About the usual pay for ${who}`;
  return `About ${Math.abs(usual.pct)}% ${usual.pct > 0 ? "above" : "below"} the usual pay for ${who}`;
}

export const OTE_NOTE =
  "OTE means on-target earnings: base pay plus the commission you'd earn by hitting your targets. The base alone is lower.";

// Where the Tailor button goes: the dashboard's tailoring for this job, through sign-in when signed out.
export function tailorHref(jobId: string, signedIn: boolean): string {
  const next = `/dashboard/jobs?tailor=${jobId}`;
  return signedIn ? next : `/login?next=${encodeURIComponent(next)}`;
}
