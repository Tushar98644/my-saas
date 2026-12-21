import type { JobOrigin } from "@/features/tailor/components/job/job-origin";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import type { Application } from "@/features/applications/lib/schema";
import { applicationForJob, copyForJob } from "@/features/applications/lib/thread";
import { countryName } from "@/features/eligibility/lib/places";
import type { RegionName } from "@/features/jobs/lib/match/looking-for";
import { SOURCE_INFO } from "@/features/jobs/lib/read/sources";
import type {
  AreaOption,
  CityLabel,
  FeedJob,
  JobHistory,
  JobMatch,
} from "@/features/jobs/lib/types";
import type { Resume } from "@/features/resume/lib/schema";
import { DAY_MS } from "@/lib/time";
import type { JobsMessages } from "@/features/dashboard/components/i18n";

// The map's height, shared with its loading place; beside the list it fits the first screen with its foot.
// Beside the list the map takes what the first screen has left under the page's header.
export const MAP_PANEL_HEIGHT = "h-112 sm:h-128 xl:h-[clamp(24rem,calc(100dvh-26rem),52rem)]";

export function defaultResumeId(resumes: readonly Resume[]): string | null {
  const newest = (list: readonly Resume[]) =>
    [...list].sort((a, b) => b.updatedAt - a.updatedAt)[0]?.id ?? null;
  return newest(resumes.filter((resume) => resume.tailor === null)) ?? newest(resumes);
}

export function matchingResumeId(resumes: readonly Resume[], picked: string | null): string | null {
  return picked && resumes.some((resume) => resume.id === picked)
    ? picked
    : defaultResumeId(resumes);
}

const JOB_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FROM_PARAM = "from";

// A link that names one job, /dashboard/jobs?<param>=<job id>; `rest` is the address without it. ?tailor= (the weekly
// email, the board, Applications) opens the job in the studio; ?job= is the way back from there, to the job itself.
export type JobParam = "tailor" | "job";

export function linkedJob(
  href: string,
  param: JobParam,
): { jobId: string | null; from: JobOrigin | null; rest: string } | null {
  const url = new URL(href);
  if (!url.searchParams.has(param)) return null;
  const value = url.searchParams.get(param) ?? "";
  const from = url.searchParams.get(FROM_PARAM) === "applications" ? "applications" : null;
  url.searchParams.delete(param);
  url.searchParams.delete(FROM_PARAM);
  return {
    jobId: JOB_ID.test(value) ? value.toLowerCase() : null,
    from,
    rest: `${url.pathname}${url.search}${url.hash}`,
  };
}

type JobKey = { id?: string; url: string };

export function tailoredFor(resumes: readonly Resume[], job: JobKey): Resume | null {
  return copyForJob(resumes, { id: job.id ?? "", url: job.url });
}

export function appliedFor(applications: readonly Application[], job: JobKey): Application | null {
  return applicationForJob(applications, { id: job.id ?? "", url: job.url });
}

export function readsLink(job: Pick<FeedJob, "source">): boolean {
  return SOURCE_INFO[job.source].liveText;
}

// A job's past, as its card says it: "Posted 3 times since Sep 4", or "Open since Jul 2".
export function historyLabel(
  history: JobHistory | null | undefined,
  now: number,
  { card }: JobsMessages,
  format: Format,
): string {
  if (!history || now === 0) return "";
  const sameYear = new Date(history.firstAt).getFullYear() === new Date(now).getFullYear();
  const date = format.date(history.firstAt, {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
  return history.posts >= 2
    ? fmt(card.reposted, { count: format.number(history.posts), date })
    : fmt(card.openSince, { date });
}

export function postedLabel(
  postedAt: number,
  now: number,
  { card }: JobsMessages,
  format: Format,
): string {
  if (now === 0) return "";
  const day = (time: number) => {
    const date = new Date(time);
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  };
  const days = Math.round((day(now) - day(postedAt)) / DAY_MS);
  if (days <= 0) return card.postedToday;
  if (days === 1) return card.postedYesterday;
  if (days < 30) return format.plural(card.postedDaysAgo, days);
  const sameYear = new Date(postedAt).getFullYear() === new Date(now).getFullYear();
  const date = format.date(postedAt, {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
  return fmt(card.postedOn, { date });
}

type Placed = Pick<FeedJob, "location" | "remote" | "employmentType"> & {
  otherPlaces?: readonly string[];
  morePlaces?: number;
};

export function placeParts(job: Placed, { card }: JobsMessages): string[] {
  const places = [job.location.trim(), ...(job.otherPlaces ?? [])].filter(Boolean).join(", ");
  const parts = [places && job.morePlaces ? `${places} (+${job.morePlaces})` : places];
  if (job.remote && !/\bremote\b/i.test(places)) parts.unshift(card.remote);
  if (job.employmentType) parts.push(card.employment[job.employmentType]);
  return parts.filter(Boolean);
}

export function placeLine(job: Placed, t: JobsMessages): string {
  return placeParts(job, t).join(", ");
}

// The place alone, for a card that says remote in its own cell: "Remote · UK" reads "UK".
export function placeOnly(job: Pick<Placed, "location" | "otherPlaces" | "morePlaces">): string {
  const places = [job.location, ...(job.otherPlaces ?? [])]
    .map((place) =>
      place
        .split("·")
        .map((part) => part.trim())
        .filter((part) => part && !/^remote$/i.test(part))
        .join(", "),
    )
    .filter(Boolean)
    .join(", ");
  return places && job.morePlaces ? `${places} (+${job.morePlaces})` : places;
}

export type SkillList = { shown: string[]; more: number };

export function skillList(items: readonly string[], max: number): SkillList {
  return { shown: items.slice(0, max), more: Math.max(0, items.length - max) };
}

// With no skills found, the reason opens with a sentence about the kind of work; the chips show the rest.
// The server's "Not found: …" sentence starts with the card's own label in every language (matchReasons.notFound).
export function matchLead(
  match: Pick<JobMatch, "found" | "missing" | "reason">,
  notFound = "Not found",
): string | null {
  if (match.found.length > 0) return null;
  const label = notFound.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return match.reason.replace(new RegExp(`\\s*${label}[^.]*?:.*$`, "s"), "").trim() || null;
}

// Otto's line: the first sentence leads, the rest follows quieter.
export function splitLead(message: string): { lead: string; rest: string } {
  const at = message.search(/[.!?]\s/);
  if (at === -1) return { lead: message, rest: "" };
  return { lead: message.slice(0, at + 1), rest: message.slice(at + 2).trim() };
}

// "Austin, TX" in the US, "Berlin, Germany" elsewhere, the country in the reader's language.
export function cityLabel(city: CityLabel, regionName?: RegionName): string {
  if (city.country === "US" && /^[A-Z]{2}$/.test(city.admin)) return `${city.name}, ${city.admin}`;
  return `${city.name}, ${(regionName ?? countryName)(city.country)}`;
}

// "California, United States", "Karnataka, India".
export function areaLabel(area: Pick<AreaOption, "name" | "country">, regionName?: RegionName) {
  return `${area.name}, ${(regionName ?? countryName)(area.country)}`;
}

// "27,000+": a round figure that stays true as the count moves, like features/jobs/lib/companies/counts.
function countClaim(n: number, format: Format): string {
  if (!Number.isFinite(n) || n < 100) return format.number(n);
  const step = n >= 1_000 ? 1_000 : 100;
  return `${format.number(Math.floor(n / step) * step)}+`;
}

export function moreWithProCopy(
  shown: number,
  matching: number,
  openJobs: number,
  { page }: JobsMessages,
  format: Format,
): { title: string; body: string } {
  return {
    title:
      matching > shown
        ? fmt(page.moreTop, { shown: format.number(shown), matching: format.number(matching) })
        : shown === 1
          ? page.moreOne
          : fmt(page.moreSome, { count: format.number(shown) }),
    body: fmt(page.moreBody, { open: countClaim(openJobs, format) }),
  };
}
