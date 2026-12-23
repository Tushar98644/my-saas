import { BRAND } from "@/config/brand";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import { formatFor } from "@/i18n/intl";
import { emailLink } from "@/lib/analytics/landing";
import { appUrl } from "@/lib/env";
import type { EmailMessage } from "@/features/notifications/lib/email";
import {
  escapeHtml,
  INK,
  MUTED,
  OTTO_HEAD_EMAIL_PATH,
} from "@/features/notifications/lib/email-style";
import { letterEmail, type EmailBlock } from "@/features/notifications/lib/layout";
import { emailMessages, localizedPath } from "@/features/notifications/lib/locale";
import { unsubscribePage } from "@/features/notifications/lib/unsubscribe-page";
import { keptIn } from "@/content/kept";
import { companyPath, JOB_MATCH_PARAM, SEO_PATHS } from "@/content/paths";
import type { ListedJob } from "@/features/jobs/lib/companies/public-pages";
import { linkRequired } from "@/features/jobs/lib/match/paywall";

// The two company alert emails: the confirmation a sign-up sends, and the daily digest of a confirmed address's new
// jobs. Both carry the one-click unsubscribe link and its List-Unsubscribe headers (letterEmail). Titles, places and
// company names come from job posts: capped here, escaped by the layout or here.

export const CONFIRM_PATH = "/api/company-alerts/confirm";
export const UNSUBSCRIBE_PATH = "/api/company-alerts/unsubscribe";

const TEXT_CHARS = 120;

function clip(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > TEXT_CHARS ? `${clean.slice(0, TEXT_CHARS - 1).trimEnd()}…` : clean;
}

const words = (locale: Locale) => emailMessages(locale).companyAlerts;

function at(path: string): string {
  return new URL(path, appUrl()).toString();
}

function tokenUrl(path: typeof CONFIRM_PATH | typeof UNSUBSCRIBE_PATH, token: string): string {
  const url = new URL(path, appUrl());
  url.searchParams.set("t", token);
  return url.toString();
}

const companyPageUrl = (locale: Locale, slug: string): string =>
  at(localizedPath(keptIn(locale, companyPath(slug)) ? locale : DEFAULT_LOCALE, companyPath(slug)));

// The free match check with the post read in from its link (job-match-tool.tsx reads ?job=).
export function matchUrl(locale: Locale, jobUrl: string): string {
  const url = new URL(localizedPath(locale, SEO_PATHS.jobMatch), appUrl());
  url.searchParams.set(JOB_MATCH_PARAM, jobUrl);
  return url.toString();
}

// The job's own page on Otto, where its apply link is.
const jobUrl = (locale: Locale, id: string): string => {
  const url = new URL(localizedPath(locale, "/"), appUrl());
  url.searchParams.set("job", id);
  return emailLink(url.toString(), CAMPAIGN, "job");
};

const links = (token: string) => ({
  ottoHeadUrl: at(OTTO_HEAD_EMAIL_PATH),
  settingsUrl: null,
  unsubscribeUrl: tokenUrl(UNSUBSCRIBE_PATH, token),
});

export type ConfirmInput = {
  to: string;
  locale: Locale;
  // The company's name as its page shows it.
  company: string;
  token: string;
  postalAddress: string;
};

export function confirmEmail(input: ConfirmInput): EmailMessage {
  const t = words(input.locale).confirm;
  const company = clip(input.company);
  return letterEmail({
    to: input.to,
    locale: input.locale,
    subject: fmt(t.subject, { company }),
    tag: "company_alert_confirm",
    lead: [fmt(t.lead, { company })],
    after: [t.ignore],
    button: { label: t.button, url: tokenUrl(CONFIRM_PATH, input.token) },
    reason: fmt(t.reason, { company, brand: BRAND.name }),
    postalAddress: input.postalAddress,
    links: links(input.token),
  });
}

type AlertJob = Pick<ListedJob, "id" | "title" | "location" | "remote" | "url" | "source">;
export type CompanyJobs = { slug: string; name: string; jobs: readonly AlertJob[] };

export type DigestInput = {
  to: string;
  locale: Locale;
  // Each followed company with new jobs, at most COMPANY_ALERTS.jobsPerEmail jobs in all.
  companies: readonly CompanyJobs[];
  token: string;
  postalAddress: string;
};

const CAMPAIGN = "company_alerts";

function jobList(input: DigestInput): EmailBlock {
  const t = words(input.locale).digest;
  const many = input.companies.length > 1;
  const groups = input.companies.map((company) => ({
    name: clip(company.name),
    items: company.jobs.map((job) => {
      const place = clip(job.location);
      const remote = job.remote && !/\bremote\b/i.test(place) ? t.remote : "";
      return {
        title: clip(job.title),
        detail: [remote, place].filter(Boolean).join(" · "),
        // Its address holds the posting's, and apply links are Pro's (src/features/jobs/lib/match/paywall.ts).
        match: linkRequired(job.source)
          ? emailLink(matchUrl(input.locale, job.url), CAMPAIGN, "match")
          : "",
        post: jobUrl(input.locale, job.id),
      };
    }),
  }));
  const text = groups
    .map((group) =>
      [
        ...(many ? [group.name] : []),
        ...group.items.map(
          (item) =>
            `- ${item.title}${item.detail ? `\n  ${item.detail}` : ""}${item.match ? `\n  ${t.match}: ${item.match}` : ""}\n  ${t.post}: ${item.post}`,
        ),
      ].join("\n"),
    )
    .join("\n\n");
  const html = groups
    .map(
      (group) =>
        `${many ? `<p style="margin:0 0 8px;font-weight:600">${escapeHtml(group.name)}</p>` : ""}<ul style="margin:0 0 16px;padding-left:20px">${group.items
          .map(
            (item) =>
              `<li style="margin:0 0 12px"><a href="${escapeHtml(item.post)}" style="color:${INK};font-weight:600">${escapeHtml(item.title)}</a>${item.detail ? `<br><span style="color:${MUTED};font-size:14px">${escapeHtml(item.detail)}</span>` : ""}<br><span style="font-size:14px">${item.match ? `<a href="${escapeHtml(item.match)}" style="color:${INK};font-weight:600">${escapeHtml(t.match)}</a> <span style="color:${MUTED}">·</span> ` : ""}<a href="${escapeHtml(item.post)}" style="color:${MUTED}">${escapeHtml(t.post)}</a></span></li>`,
          )
          .join("")}</ul>`,
    )
    .join("\n");
  return { text, html };
}

export function digestEmail(input: DigestInput): EmailMessage | null {
  const [first] = input.companies;
  const total = input.companies.reduce((sum, company) => sum + company.jobs.length, 0);
  if (!first || total === 0) return null;
  const t = words(input.locale).digest;
  const format = formatFor(input.locale);
  const name = clip(first.name);
  const subject =
    input.companies.length > 1
      ? format.plural(t.subjectMany, total)
      : format.plural(t.subject, total, { company: name });
  return letterEmail({
    to: input.to,
    locale: input.locale,
    subject,
    tag: "company_alerts",
    lead: [t.lead],
    middle: jobList(input),
    button: {
      label: fmt(t.button, { company: name }),
      url: emailLink(companyPageUrl(input.locale, first.slug), CAMPAIGN, "company"),
    },
    reason: fmt(t.reason, { brand: BRAND.name }),
    postalAddress: input.postalAddress,
    links: links(input.token),
  });
}

// The confirm and unsubscribe links' pages (src/app/api/company-alerts/*): a GET asks and its button posts, because
// mail scanners open every link in an email.
export function alertPage(
  status: number,
  locale: Locale,
  copy: { title: string; message: string; action?: string; press?: string },
): Response {
  const html = unsubscribePage({
    title: copy.title,
    message: copy.message,
    action: copy.action ?? null,
    press: copy.press ?? "",
    settingsUrl: null,
    ottoHeadUrl: at(OTTO_HEAD_EMAIL_PATH),
    locale,
  });
  return new Response(html, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "text/html; charset=utf-8",
      "Referrer-Policy": "no-referrer",
    },
  });
}

export const pageWords = (locale: Locale) => words(locale).page;
