// Pure and safe in the browser: where a visitor first came from, kept in one first-party cookie for 30 days
// and saved to the account when it signs up (src/features/auth/lib/users.ts). Only the first page's path, the other site's
// host and the campaign tags: never the full address, a query string or anything about the person.
import { cleanUrl } from "./privacy";

export const SOURCE_COOKIE = "otto_src";
export const SOURCE_COOKIE_MAX_AGE_S = 30 * 24 * 60 * 60;

export type SignupSource = {
  path?: string;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  ref?: string;
};

// Short keys keep the cookie small; the params each field is read from on the landing address.
const FIELDS = [
  ["path", "p", null],
  ["referrer", "r", null],
  ["utmSource", "s", "utm_source"],
  ["utmMedium", "m", "utm_medium"],
  ["utmCampaign", "c", "utm_campaign"],
  ["ref", "f", "ref"],
] as const satisfies readonly (readonly [keyof SignupSource, string, string | null])[];

const MAX_PATH = 200;
const MAX_TAG = 100;
const PATH = /^\/[\w\-./~%:]*$/;
const HOST = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*$/;
const TAG_CHAR = /[^\w.\-~+]/g;

function cleanPath(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const path = cleanUrl(value).slice(0, MAX_PATH);
  return PATH.test(path) && !path.includes("@") ? path : undefined;
}

function cleanHost(value: string | null | undefined): string | undefined {
  const host = value?.trim().toLowerCase().replace(/\.$/, "");
  return host && host.length <= MAX_TAG && HOST.test(host) ? host : undefined;
}

// Anything outside the allowed characters becomes "_"; a value that looks like an email is dropped.
function cleanTag(value: string | null | undefined): string | undefined {
  if (!value || value.includes("@")) return undefined;
  const tag = value.trim().slice(0, MAX_TAG).replace(TAG_CHAR, "_");
  return /[A-Za-z0-9]/.test(tag) ? tag : undefined;
}

function clean(field: keyof SignupSource, value: string | null | undefined): string | undefined {
  if (field === "path") return cleanPath(value);
  if (field === "referrer") return cleanHost(value);
  return cleanTag(value);
}

export function cleanSignupSource(source: SignupSource): SignupSource {
  const out: SignupSource = {};
  for (const [field] of FIELDS) {
    const value = clean(field, source[field]);
    if (value) out[field] = value;
  }
  return out;
}

function sameSite(host: string, own: string): boolean {
  const a = host.replace(/^www\./, "");
  const b = own.toLowerCase().replace(/^www\./, "");
  return a === b || a.endsWith(`.${b}`) || b.endsWith(`.${a}`);
}

// The landing page's path, the referring site's host (not ours) and its tags.
export function landingSource(href: string, referrer: string): SignupSource {
  const url = new URL(href);
  const source: SignupSource = { path: url.pathname };
  try {
    const host = referrer ? new URL(referrer).hostname : "";
    if (host && !sameSite(host.toLowerCase(), url.hostname)) source.referrer = host;
  } catch {
    // An unreadable referrer is just left out.
  }
  for (const [field, , param] of FIELDS) {
    if (param) source[field] = url.searchParams.get(param) ?? undefined;
  }
  return cleanSignupSource(source);
}

// Characters every field is limited to need no escaping in a cookie, but the "&" and "=" between them do.
export function formatSourceCookie(source: SignupSource): string {
  const params = new URLSearchParams();
  for (const [field, key] of FIELDS) {
    const value = source[field];
    if (value) params.set(key, value);
  }
  return encodeURIComponent(params.toString());
}

// Takes the cookie's value as sent (escaped) or as Next's cookie reader hands it back (unescaped).
export function parseSourceCookie(value: string | null | undefined): SignupSource | null {
  if (!value) return null;
  let text = value;
  if (!text.includes("=")) {
    try {
      text = decodeURIComponent(text);
    } catch {
      return null;
    }
  }
  const params = new URLSearchParams(text);
  const source: SignupSource = {};
  for (const [field, key] of FIELDS) source[field] = params.get(key) ?? undefined;
  const cleaned = cleanSignupSource(source);
  return Object.keys(cleaned).length ? cleaned : null;
}

// The browser side: once per visitor, on the first page it opens; a visitor who refuses tracking gets none.
export function captureSignupSource(
  doc: Pick<Document, "cookie" | "referrer">,
  href: string,
  refused: boolean,
): boolean {
  if (refused) return false;
  if (doc.cookie.split("; ").some((entry) => entry.startsWith(`${SOURCE_COOKIE}=`))) return false;
  const source = landingSource(href, doc.referrer);
  if (!source.path) return false;
  const secure = href.startsWith("https:") ? "; Secure" : "";
  doc.cookie = `${SOURCE_COOKIE}=${formatSourceCookie(source)}; Max-Age=${SOURCE_COOKIE_MAX_AGE_S}; Path=/; SameSite=Lax${secure}`;
  return true;
}
