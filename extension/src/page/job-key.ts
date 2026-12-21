import { canonicalJobUrl, jobSiteOf } from "@/features/extension/lib/urls";

// What stays the same across a job's post, its apply steps and its sign-in page, so the badge keeps the job it found.

const REDIRECT_PARAMS = [
  "redirect",
  "redirect_uri",
  "redirectUrl",
  "returnUrl",
  "return_to",
  "next",
];
const APPLY_TAIL =
  /\/(?:apply|applications?(?:\/new)?|apply-now|applynow|applyManually|autofillWithResume|useMyLastApplication|confirmation|thanks|thank-you)(?:\/.*)?$/i;

function parse(input: string): URL | null {
  try {
    const url = new URL(input);
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

// A sign-in step names the job it goes back to: "/login?redirect=/en-US/site/job/…/apply".
function redirectTarget(url: URL): URL | null {
  for (const name of REDIRECT_PARAMS) {
    const value = url.searchParams.get(name);
    if (!value) continue;
    const target = parse(new URL(value, url.origin).href);
    if (target && target.origin === url.origin && target.href !== url.href) return target;
  }
  return null;
}

export function jobKey(input: string, depth = 0): string | null {
  const url = parse(input);
  if (!url) return null;
  const back = depth === 0 ? redirectTarget(url) : null;
  if (back) return jobKey(back.href, depth + 1);
  const host = url.hostname.toLowerCase();
  if (jobSiteOf(url.href) === "workday") {
    // Workday rewrites the location part ("US-CA-Remote" to "US%2C-CA%2C-Remote") once applying starts; the job's own part stays.
    const slug = /\/(?:job\/[^/]+|details)\/([^/?#]+)/.exec(url.pathname)?.[1];
    return slug ? `${host}|${decodeURIComponent(slug).toLowerCase()}` : null;
  }
  const canonical = canonicalJobUrl(url.href);
  if (!canonical) return null;
  const clean = new URL(canonical);
  clean.pathname = clean.pathname.replace(APPLY_TAIL, "").replace(/\/$/, "") || "/";
  return `${clean.hostname}${clean.pathname}${clean.search}`.toLowerCase();
}

export function sameJob(a: string, b: string): boolean {
  const first = jobKey(a);
  return first !== null && first === jobKey(b);
}

// The job's own page behind an apply step: "/jobs/12/apply" is "/jobs/12".
export function jobPageUrl(input: string): string | null {
  const canonical = canonicalJobUrl(input);
  if (!canonical) return null;
  const url = new URL(canonical);
  url.pathname = url.pathname.replace(APPLY_TAIL, "") || "/";
  return url.href;
}
