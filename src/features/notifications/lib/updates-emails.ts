import { BRAND } from "@/config/brand";
import { PRO_TRIAL } from "@/config/plans";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import { formatFor } from "@/i18n/intl";
import type { EmailMessage } from "./email";
import { escapeHtml, INK, MUTED } from "./email-style";
import { letterEmail, type EmailBlock, type EmailLinks } from "./layout";
import { emailMessages } from "./locale";

// The two optional emails (src/lib/cron/optional-emails.ts). Titles, companies and places come from job posts: capped, and escaped by the layout or here.

export type DigestJob = {
  id: string;
  title: string;
  company: string;
  location: string;
  remote: boolean;
  url: string;
};

export type UpdatesEmailBase = {
  to: string;
  locale: Locale;
  // The sender's postal address, already checked to be set.
  postalAddress: string;
  links: EmailLinks;
  // Jobs and the $1 trial, tagged for click counts (emailLink).
  jobsUrl: string;
  trialUrl: string;
};

export type MatchesEmailInput = UpdatesEmailBase & {
  // New matches found; Free lists its closest few of them.
  found: number;
  jobs: readonly DigestJob[];
  free: boolean;
  // Matches only Pro shows ("+N more on Pro").
  more: number;
};

const TEXT_CHARS = 120;

function clip(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > TEXT_CHARS ? `${clean.slice(0, TEXT_CHARS - 1).trimEnd()}…` : clean;
}

function updates(locale: Locale) {
  return emailMessages(locale).updates;
}

function trialPrice(locale: Locale): string {
  return formatFor(locale).currency(PRO_TRIAL.priceUsd, "USD", {
    trailingZeroDisplay: "stripIfInteger",
  });
}

function trialLabel(locale: Locale): string {
  return fmt(updates(locale).trial, { price: trialPrice(locale), days: PRO_TRIAL.days });
}

function reason(locale: Locale): string {
  return fmt(updates(locale).reason, { brand: BRAND.name });
}

// The Jobs tab opens the job ready to tailor; the employer's page stays one link away.
export function tailorUrl(jobsUrl: string, jobId: string): string {
  const url = new URL(jobsUrl);
  url.searchParams.set("tailor", jobId);
  if (url.searchParams.has("utm_content")) url.searchParams.set("utm_content", "tailor");
  return url.toString();
}

function jobList(input: MatchesEmailInput): EmailBlock {
  const t = updates(input.locale).weekly;
  const items = input.jobs.map((job) => {
    const place = clip(job.location);
    const remote = job.remote && !/\bremote\b/i.test(place) ? t.remote : "";
    return {
      title: clip(job.title),
      detail: [clip(job.company), remote, place].filter(Boolean).join(" · "),
      tailor: tailorUrl(input.jobsUrl, job.id),
      // Apply links are for Pro (src/features/jobs/lib/match/paywall.ts): Free's email links Otto only.
      post: input.free ? "" : job.url,
    };
  });
  const text = items
    .map(
      (item) =>
        `- ${item.title}\n  ${item.detail}\n  ${t.tailor}: ${item.tailor}${item.post ? `\n  ${t.post}: ${item.post}` : ""}`,
    )
    .join("\n");
  const html = `<ul style="margin:0 0 16px;padding-left:20px">${items
    .map(
      (item) =>
        `<li style="margin:0 0 12px"><a href="${escapeHtml(item.tailor)}" style="color:${INK};font-weight:600">${escapeHtml(item.title)}</a><br><span style="color:${MUTED};font-size:14px">${escapeHtml(item.detail)}</span><br><span style="font-size:14px"><a href="${escapeHtml(item.tailor)}" style="color:${INK};font-weight:600">${escapeHtml(t.tailor)}</a>${item.post ? ` <span style="color:${MUTED}">·</span> <a href="${escapeHtml(item.post)}" style="color:${MUTED}">${escapeHtml(t.post)}</a>` : ""}</span></li>`,
    )
    .join("")}</ul>`;
  return { text, html };
}

// Free sees "+N more on Pro" and the trial; Pro sees its top matches and nothing to buy.
function upsell(input: MatchesEmailInput) {
  if (!input.free) return { after: [], secondary: undefined };
  const format = formatFor(input.locale);
  const more = input.more > 0 ? [format.plural(updates(input.locale).weekly.more, input.more)] : [];
  return { after: more, secondary: { label: trialLabel(input.locale), url: input.trialUrl } };
}

export function weeklyMatchesEmail(input: MatchesEmailInput): EmailMessage {
  const t = updates(input.locale).weekly;
  const format = formatFor(input.locale);
  const found = Math.max(input.found, input.jobs.length);
  const lead =
    found > input.jobs.length
      ? `${format.plural(t.lead, found)} ${format.plural(t.closest, input.jobs.length)}`
      : format.plural(t.lead, found);
  return letterEmail({
    to: input.to,
    locale: input.locale,
    subject: format.plural(t.subject, found),
    tag: "weekly_jobs",
    lead: [lead],
    middle: jobList(input),
    ...upsell(input),
    button: { label: t.button, url: input.jobsUrl },
    reason: reason(input.locale),
    postalAddress: input.postalAddress,
    links: input.links,
  });
}

export function januaryEmail(input: MatchesEmailInput): EmailMessage {
  const t = updates(input.locale).january;
  const listed = input.jobs.length > 0;
  return letterEmail({
    to: input.to,
    locale: input.locale,
    subject: t.subject,
    tag: "january",
    lead: [t.lead, listed ? t.here : t.none],
    ...(listed ? { middle: jobList(input) } : {}),
    ...upsell(input),
    button: { label: t.button, url: input.jobsUrl },
    reason: reason(input.locale),
    postalAddress: input.postalAddress,
    links: input.links,
  });
}
