import { toTime } from "@/features/jobs/lib/posting/posting";
import { payFromFields } from "@/features/jobs/lib/facts/pay";
import { citiesIn, distanceKm, type City } from "@/features/jobs/lib/geo/cities";
import { seniorityForYears } from "@/features/jobs/lib/match/level";
import type { EmploymentType } from "@/features/jobs/lib/types";
import { RUSSIAN_FIELDS } from "./official-kinds";
import { httpsLink, type RawJob } from "./shared";

// Работа в России (Rostrud), the national job register: every open vacancy in one XML file a day, about 2.9 GB, read in
// byte ranges side by side (registers.ts). Open data "для использования без ограничений", with a link to trudvsem.ru
// when copied (credited on the terms page). Its data host's robots.txt says Disallow: /; the owner chose to read the
// open-data file anyway (2026-12-22, docs/job-sources.md). Only the fields below are read: never the record's contact
// person, e-mails or phones.

export const TRUDVSEM_LIST = "https://opendata.trudvsem.ru/7710538364-vacancy/";

// The newest data file the dataset's list names.
export function trudvsemFile(list: string): URL | null {
  const files = [
    ...list.matchAll(/<source>\s*(https:\/\/[^<\s]+\/data-[^<\s]+\.xml)\s*<\/source>/g),
  ];
  const last = files.at(-1)?.[1];
  return last ? new URL(last) : null;
}

const TYPES: Record<string, EmploymentType> = {
  "Полная занятость": "full_time",
  "Частичная занятость": "part_time",
  "Временная работа": "temporary",
  "Сезонная работа": "temporary",
  Стажировка: "internship",
  // Half the records leave busyType out: the schedule says it.
  "Полный рабочий день": "full_time",
  "Неполный рабочий день/неполная рабочая неделя": "part_time",
};
const REMOTE = /удален|дистанц/i;

// The years the record asks for. Its form starts at 0 and surgeons keep it, so 0 counts only for work that needs no
// training either.
const UNTRAINED = new Set([
  "Требования не предъявляются",
  "Общее образование",
  "Среднее общее образование",
]);
function levelAsked(record: string) {
  const years = Number(tag(record, "experienceRequirements") ?? NaN);
  if (years > 0) return seniorityForYears(years);
  return years === 0 && UNTRAINED.has(tag(record, "educationType") ?? "") ? "junior" : null;
}

const tag = (record: string, name: string): string | undefined => {
  const match = record.match(new RegExp(`<${name}>([^<]*)</${name}>`));
  return match ? decode(match[1]!).trim() || undefined : undefined;
};
const decode = (value: string) =>
  value.replace(
    /&(lt|gt|quot|apos|amp);/g,
    (_, name: string) => ({ lt: "<", gt: ">", quot: '"', apos: "'", amp: "&" })[name]!,
  );
// "2026-11-26T11:53:26+0300": Date.parse wants the offset's colon.
const timeOf = (value: string | undefined) => toTime(value?.replace(/([+-]\d\d)(\d\d)$/, "$1:$2"));

// Russia's cities in 1° cells: a job's map point finds the nearest within 40 km among a few cells, not all of them.
let grid: Map<string, City[]> | null = null;
const cell = (lat: number, lng: number) => `${Math.floor(lat)}:${Math.floor(lng)}`;
export function nearestRussianCity(lat: number, lng: number): City | null {
  if (!grid) {
    grid = new Map();
    for (const city of citiesIn("RU")) {
      const key = cell(city.lat, city.lng);
      (grid.get(key) ?? grid.set(key, []).get(key)!).push(city);
    }
  }
  let best: City | null = null;
  let bestKm = 40;
  for (let dLat = -1; dLat <= 1; dLat++)
    for (let dLng = -1; dLng <= 1; dLng++)
      for (const city of grid.get(cell(lat + dLat, lng + dLng)) ?? []) {
        const km = distanceKm({ lat, lng }, city);
        if (km < bestKm) [best, bestKm] = [city, km];
      }
  return best;
}

// The record's region as its two-digit number ("77" is Moscow), "00" for none: its board (store.ts feedTokens).
export const trudvsemRegion = (record: string): string =>
  /^\d\d/.exec(tag(record, "stateRegionCode") ?? "")?.[0] ?? "00";

// The register also lists Ukraine's occupied regions: Zaporizhzhia, Crimea, Sevastopol, Donetsk, Luhansk and Kherson.
// They are not Russia, which is how this source's jobs are shown, and trade with them is under sanctions: left out.
const LEFT_OUT: ReadonlySet<string> = new Set(["90", "91", "92", "93", "94", "95"]);

// One <vacancy …>…</vacancy> record, or null when it is hidden, removed, in a region left out or lacks a title, an
// employer or a link.
export function parseTrudvsemVacancy(record: string): RawJob | null {
  if (tag(record, "deleted") === "true" || tag(record, "visibility") !== "Видно всем") return null;
  if (LEFT_OUT.has(trudvsemRegion(record))) return null;
  const title = tag(record, "vacancyName");
  const company = tag(record, "fullCompanyName");
  const url = httpsLink(tag(record, "vacancyUrl"));
  // ".../vacancy/card/{employer}/{vacancy}": both parts, so the store keeps one link pattern, not 460,000 links.
  const externalId = url?.split("/card/")[1];
  if (!externalId || !title || !company || !url) return null;
  const [lat, lng] = [Number(tag(record, "latitude")), Number(tag(record, "longitude"))];
  const city = lat && lng ? nearestRussianCity(lat, lng) : null;
  const busy = tag(record, "busyType") ?? "";
  const schedule = tag(record, "scheduleType") ?? "";
  const field = RUSSIAN_FIELDS[tag(record, "codeProfessionalSphere") ?? ""];
  const [min, max] = [Number(tag(record, "salaryMin")), Number(tag(record, "salaryMax"))];
  return {
    externalId,
    company,
    title,
    location: city ? `${city.ascii}, Russia` : "Russia",
    remote: REMOTE.test(busy) || REMOTE.test(schedule),
    employmentType: TYPES[busy] ?? TYPES[schedule] ?? null,
    seniority: levelAsked(record),
    ...(field ? { work: { kind: field } } : {}),
    postedAt: timeOf(tag(record, "datePublished")) ?? timeOf(tag(record, "creationDate")),
    validThrough: null,
    url,
    // Never kept: 460,000 posts would be about 130 MB, and neither the register's API (no answer in 45 s) nor its job
    // page (no post in its HTML) gives one back while a person waits. The card links to the register's page.
    text: "",
    // Monthly roubles; null, not absent: without both ends the text's figure is no range.
    pay:
      min > 0 && max >= min ? payFromFields({ min, max, currency: "RUB", period: "month" }) : null,
  };
}
