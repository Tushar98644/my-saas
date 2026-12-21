import { cityById } from "@/features/jobs/lib/geo/cities";
import { citySlug } from "@/features/board/lib/places";
import { placeLabel } from "@/features/board/lib/search";
import { SEO_PATHS } from "@/content/paths";
import { LIST_COUNTRIES, listCountry } from "./countries";
import { KIND_SUBJECTS, REMOTE_PREFIX, ROLE_SUBJECTS, type Subject } from "./subjects";

// Which job list pages there are (docs/job-files.md "Job list pages"). A page needs real jobs behind it: enough of
// them, and not all one company's. The best ones come first, so a limit leaves out the least useful.

export const JOBS_FOR_A_LIST = 20;
// One that has a page keeps it down to this many, so an address doesn't come and go with a job or two.
export const JOBS_TO_KEEP_A_LIST = 8;
export const MAX_LISTS = 2_500;
// More than this share from one company is that company's page again, not a list.
export const ONE_COMPANY_AT_MOST = 0.6;

export type ListPlace = {
  kind: "country" | "city";
  slug: string;
  // After "in": "Germany", "the United States", "Berlin, Germany".
  said: string;
  country: string;
  weight: number;
  params: Readonly<Record<string, string>>;
};

export type JobList = {
  // Under /jobs/: "software-engineer", "remote-nurse/canada".
  path: string;
  subject: Subject;
  remote: boolean;
  place: ListPlace | null;
  // The board's filters that show the same jobs.
  params: Readonly<Record<string, string>>;
  total: number;
};

// What choosing pages needs to know of a search: src/features/jobs/lib/files/job-lists.ts asks the job files.
export type ListCounts = {
  total: number;
  countries: readonly { code: string; n: number }[];
  // GeoNames ids.
  cities: readonly { city: number; n: number }[];
};
export type CountOf = (params: Readonly<Record<string, string>>) => Promise<ListCounts>;

export const JOB_LISTS_PATH = SEO_PATHS.jobLists;
export const jobListPath = (list: Pick<JobList, "path">) => `${JOB_LISTS_PATH}/${list.path}`;

const countryPlace = (code: string): ListPlace | null => {
  const found = listCountry(code);
  return found
    ? {
        kind: "country",
        slug: found.slug,
        said: found.said,
        country: code,
        weight: found.weight,
        params: { country: code },
      }
    : null;
};

const cityPlace = (id: number): ListPlace | null => {
  const city = cityById(id);
  const of = city && listCountry(city.country);
  const label = placeLabel(id);
  if (!city || !of?.cities || !label) return null;
  return {
    kind: "city",
    slug: citySlug(city),
    said: label,
    country: city.country,
    // A city's page is found less often than its country's.
    weight: of.weight * 0.8,
    params: { where: label.toLowerCase() },
  };
};

// A name inside a sentence: "registered nurse", but "iOS engineer", "HR manager", "Salesforce developer".
const PROPER = /^(Android|DevOps|Salesforce)\b/;
export const inSentence = (name: string) =>
  /^.[A-Z]/.test(name) || PROPER.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1);

// "Registered nurse jobs", "Remote registered nurse jobs", "Internships", "Jobs".
export function whatTitle({ subject, remote }: Pick<JobList, "subject" | "remote">): string {
  if (subject.slug === "in") return "Jobs";
  if (subject.slug === "internships") return "Internships";
  return remote && subject.field !== "kind"
    ? `Remote ${inSentence(subject.name)} jobs`
    : `${subject.name} jobs`;
}

export const listTitle = (list: Pick<JobList, "subject" | "remote" | "place">) =>
  list.place ? `${whatTitle(list)} in ${list.place.said}` : whatTitle(list);

// The same words after a number: "1,204 registered nurse jobs in Canada".
export const listSaid = (list: Pick<JobList, "subject" | "remote" | "place">) =>
  inSentence(listTitle(list));

export function listOf(
  subject: Subject,
  remote: boolean,
  place: ListPlace | null,
  total: number,
): JobList {
  const slug =
    remote && subject.field !== "kind" ? `${REMOTE_PREFIX}${subject.slug}` : subject.slug;
  return {
    path: place ? `${slug}/${place.slug}` : slug,
    subject,
    remote: remote || subject.slug === "remote",
    place,
    params: { ...subject.params, ...(remote ? { workplace: "remote" } : {}), ...place?.params },
    total,
  };
}

// A page about a country or city is worth its jobs (up to a point: 5,000 is no better than 500) times how much people
// there look for work and pay for help with it. Pages with no place are the ones the others link from: always first.
const ENOUGH = 500;
const worth = (list: JobList) =>
  list.place
    ? Math.min(list.total, ENOUGH) * list.place.weight * (list.remote ? 1.5 : 1)
    : ENOUGH * 10;

export async function chooseLists(
  countOf: CountOf,
  { had = new Set<string>(), max = MAX_LISTS }: { had?: ReadonlySet<string>; max?: number } = {},
): Promise<JobList[]> {
  const asked = [
    ...KIND_SUBJECTS.map((subject) => ({ subject, remote: false })),
    ...ROLE_SUBJECTS.flatMap((subject) => [
      { subject, remote: false },
      { subject, remote: true },
    ]),
  ];
  const found = (
    await Promise.all(
      asked.map(async ({ subject, remote }) => {
        const base = listOf(subject, remote, null, 0);
        const counts = await countOf(base.params);
        const countries = counts.countries.flatMap(({ code, n }) => {
          const place = countryPlace(code);
          return place ? [listOf(subject, remote, place, n)] : [];
        });
        // Remote work has a country to be allowed in, not a city.
        const cities = base.remote
          ? []
          : counts.cities.flatMap(({ city, n }) => {
              const place = cityPlace(city);
              return place ? [listOf(subject, remote, place, n)] : [];
            });
        // "Jobs" with no place is the hub (/jobs).
        const all = subject.slug === "in" ? [] : [{ ...base, total: counts.total }];
        return [...all, ...countries, ...cities];
      }),
    )
  ).flat();
  const byPath = new Map<string, JobList>();
  for (const list of found)
    if (list.total >= (had.has(list.path) ? JOBS_TO_KEEP_A_LIST : JOBS_FOR_A_LIST))
      if (!byPath.has(list.path)) byPath.set(list.path, list);
  return [...byPath.values()]
    .sort(
      (a, b) =>
        Number(had.has(b.path)) - Number(had.has(a.path)) ||
        worth(b) - worth(a) ||
        b.total - a.total ||
        (a.path < b.path ? -1 : 1),
    )
    .slice(0, max);
}

// The order places are offered in: best countries first, then the most jobs.
const countryRank = new Map(LIST_COUNTRIES.map(({ code }, at) => [code, at]));
export const byPlaceWorth = (a: JobList, b: JobList) =>
  (b.place?.weight ?? 0) - (a.place?.weight ?? 0) ||
  (countryRank.get(a.place?.country ?? "") ?? 99) -
    (countryRank.get(b.place?.country ?? "") ?? 99) ||
  b.total - a.total;
