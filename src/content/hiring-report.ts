import { BRAND } from "@/config/brand";
import { fmt } from "@/i18n/format";
import { englishMessages } from "@/i18n/messages";
import { countryName } from "@/features/eligibility/lib/places";
import { cityById } from "@/features/jobs/lib/geo/cities";
import type { HiringReport } from "@/features/jobs/lib/companies/hiring-report";
import { absoluteUrl } from "@/lib/seo/urls";
import { SEO_PATHS } from "./paths";

export type DatedReport = HiringReport & { builtAt: number };

const UTC_DAY: Intl.DateTimeFormatOptions = {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
};

// The day the report's numbers were read; today when they couldn't be.
export const reportAt = (report: { builtAt: number } | null): number =>
  report?.builtAt ?? Date.now();

// The report is named for the month its data was read in, as the page's own date line says.
export const reportMonth = (at: number): string =>
  new Date(at).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

export const reportDate = (at: number): string => new Date(at).toLocaleDateString("en-US", UTC_DAY);

export const isoDay = (at: number): string => new Date(at).toISOString().slice(0, 10);

// A share in percent with one decimal, 0 for nothing to share.
export const sharePercent = (part: number, whole: number): number =>
  whole > 0 ? Math.round((part / whole) * 1_000) / 10 : 0;

export const cityLabel = (id: number): { city: string; country: string } | null => {
  const city = cityById(id);
  return city ? { city: city.name, country: countryName(city.country) } : null;
};

export function reportCitation(report: DatedReport, base?: string): string {
  return fmt(englishMessages().hiringReport.cite.citation, {
    brand: BRAND.name,
    month: reportMonth(report.builtAt),
    date: reportDate(report.builtAt),
    url: absoluteUrl(SEO_PATHS.hiringReport, base),
  });
}

// Quoted when needed; a name starting like a formula gets a leading ' so a spreadsheet never runs it.
const cell = (value: string | number): string => {
  const text =
    typeof value === "string" && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

// Every table on the page in one long CSV: the day, table, group, item, open jobs and share of that group's jobs.
export function reportCsv(report: DatedReport): string {
  const words = englishMessages();
  const t = words.hiringReport;
  const families = words.jobPages.families;
  const { startups, others } = report;
  const day = isoDay(report.builtAt);
  const rows: (string | number)[][] = [["as_of", "table", "group", "item", "jobs", "share_pct"]];
  const add = (table: string, group: string, item: string, n: number, whole: number | null) =>
    rows.push([day, table, group, item, n, whole === null ? "" : sharePercent(n, whole)]);
  add("summary", "startups", t.stats.jobs, startups.total, null);
  add("summary", "startups", t.stats.companies, startups.companies, null);
  add("summary", "startups", t.stats.remote, startups.remote, startups.total);
  add("summary", "startups", t.stats.newWeek, startups.newWeek, startups.total);
  add("yc", "startups", t.yc.yc, startups.yc, startups.total);
  add("yc", "startups", t.yc.other, startups.total - startups.yc, startups.total);
  for (const company of report.companies)
    add("top_startups", "startups", company.name, company.n, startups.total);
  for (const side of [
    ["startups", startups],
    ["other_companies", others],
  ] as const) {
    for (const tally of side[1].families)
      add("roles", side[0], families[tally.key], tally.n, side[1].total);
    for (const tally of side[1].levels)
      add("seniority", side[0], t.levels.names[tally.key], tally.n, side[1].total);
    add("remote", side[0], t.compare.remote, side[1].remote, side[1].total);
  }
  for (const tally of report.cities) {
    const label = cityLabel(tally.key);
    if (label)
      add("cities", "startups", `${label.city}, ${label.country}`, tally.n, startups.total);
  }
  for (const tally of report.countries)
    add("countries", "startups", countryName(tally.key), tally.n, startups.total);
  return `${rows.map((row) => row.map(cell).join(",")).join("\n")}\n`;
}
