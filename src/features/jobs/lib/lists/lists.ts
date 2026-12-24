import { cityById } from "@/features/jobs/lib/geo/cities";
import { cityOfSlug, citySlug } from "@/features/board/lib/places";
import { placeLabel } from "@/features/board/lib/search";
import { SEO_PATHS } from "@/content/paths";
import { LIST_COUNTRIES, listCountry } from "./countries";
import {
  KIND_SUBJECTS,
  REMOTE_PREFIX,
  ROLE_SUBJECTS,
  UNDER_SUBJECTS,
  type Subject,
} from "./subjects";

export const JOBS_FOR_A_LIST = 20;
// One that has a page keeps it down to this many, so an address doesn't come and go with a job or two.
export const JOBS_TO_KEEP_A_LIST = 8;
export const MAX_LISTS = 2_500;
export const ONE_COMPANY_AT_MOST = 0.6;
// A new list must be further from the others than this, so an address doesn't come and go.
export const SAME_JOBS_AT_MOST = 0.7;
export const SAME_JOBS_FOR_A_LIST = 0.6;

export type ListPlace = {
  kind: "country" | "city";
  slug: string;
  said: string;
  country: string;
  weight: number;
  params: Readonly<Record<string, string>>;
};

export type JobList = {
  path: string;
  subject: Subject;
  remote: boolean;
  place: ListPlace | null;
  params: Readonly<Record<string, string>>;
  total: number;
};

// Each job is a number, the same one in every search, lowest first.
export type ListCounts = {
  jobs: Int32Array;
  countries: readonly { code: string; jobs: Int32Array }[];
  // GeoNames ids.
  cities: readonly { city: number; jobs: Int32Array }[];
};
export type ListFacts = {
  // Half of the `n` posts that state pay lie between low and high, a year, in the main currency.
  pay: { low: number; middle: number; high: number; currency: string; n: number } | null;
  skills: readonly { name: string; share: number }[];
  offers: number;
  offering: ReadonlySet<string>;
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
    weight: of.weight * 0.8,
    params: { where: label.toLowerCase() },
  };
};

const PROPER = /^(Android|DevOps|Salesforce)\b/;
export const inSentence = (name: string) =>
  /^.[A-Z]/.test(name) || PROPER.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1);

export function whatTitle({ subject, remote }: Pick<JobList, "subject" | "remote">): string {
  if (subject.slug === "in") return "Jobs";
  if (subject.under === "visa-sponsorship")
    return subject.field === "kind"
      ? `${subject.name} jobs with visa sponsorship`
      : `${subject.name} visa sponsorship jobs`;
  if (subject.under === "startups") return `Startup ${inSentence(subject.name)} jobs`;
  if (subject.slug === "internships") return "Internships";
  return remote && subject.field !== "kind"
    ? `Remote ${inSentence(subject.name)} jobs`
    : `${subject.name} jobs`;
}

export const listTitle = (list: Pick<JobList, "subject" | "remote" | "place">) =>
  list.place ? `${whatTitle(list)} in ${list.place.said}` : whatTitle(list);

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
  const at = place ? [slug, place.slug] : [slug];
  return {
    path: subject.under ? `${subject.under}/${at.join("-")}` : at.join("/"),
    subject,
    remote: remote || subject.slug === "remote",
    place,
    params: { ...subject.params, ...(remote ? { workplace: "remote" } : {}), ...place?.params },
    total,
  };
}

export function listAt(page: string): JobList | null {
  const [what = "", where] = page.split("/");
  const named = (slug: string) =>
    [...KIND_SUBJECTS, ...ROLE_SUBJECTS].find((subject) => subject.slug === slug);
  const remote = !named(what) && what.startsWith(REMOTE_PREFIX);
  const subject = named(remote ? what.slice(REMOTE_PREFIX.length) : what);
  if (!subject) return null;
  if (!where) return listOf(subject, remote, null, 0);
  const country = LIST_COUNTRIES.find(({ slug }) => slug === where);
  const role = UNDER_SUBJECTS.filter(
    ({ under, slug }) => under === subject.slug && (where === slug || where.startsWith(`${slug}-`)),
  ).sort((a, b) => b.slug.length - a.slug.length)[0];
  if (!country && role) {
    const rest = where.slice(role.slug.length + 1);
    const within = LIST_COUNTRIES.find(({ slug }) => slug === rest);
    return rest && !within
      ? null
      : listOf(role, false, within ? countryPlace(within.code) : null, 0);
  }
  const city = country ? null : cityOfSlug(where);
  const place = country ? countryPlace(country.code) : city && cityPlace(city.id);
  return place ? listOf(subject, remote, place, 0) : null;
}

// The longest name first, so "Embedded software engineer" isn't read as "Software engineer".
const ROLE_NAMES = new Map(ROLE_SUBJECTS.map((subject) => [subject.name.toLowerCase(), subject]));
const ROLE_IN_TITLE = new RegExp(
  `\\b(?:${[...ROLE_NAMES.keys()].sort((a, b) => b.length - a.length).join("|")})\\b`,
);
export const roleIn = (title: string): Subject | null =>
  ROLE_NAMES.get(ROLE_IN_TITLE.exec(title.toLowerCase())?.[0] ?? "") ?? null;

export function listsNear(
  { titles, country }: { titles: readonly string[]; country: string | null },
  live: ReadonlySet<string>,
  most = 5,
): JobList[] {
  const roles = new Map<Subject, number>();
  for (const role of titles.map(roleIn)) if (role) roles.set(role, (roles.get(role) ?? 0) + 1);
  const place = country ? countryPlace(country) : null;
  const near = [...roles]
    .sort((a, b) => b[1] - a[1])
    .flatMap(([subject]) => {
      const found = [place, null]
        .map((where) => listOf(subject, false, where, 0))
        .find((list) => live.has(list.path));
      return found ?? [];
    })
    .slice(0, most - 1);
  const everyJob = place && listAt(`in/${place.slug}`);
  return everyJob && live.has(everyJob.path) ? [...near, everyJob] : near;
}

// 5,000 jobs are no better than 500; pages with no place come first, as the others link from them.
const ENOUGH = 500;
const WAY_WORTH = { "visa-sponsorship": 3, startups: 1.5 };
const wayWorth = ({ subject, remote }: JobList) =>
  subject.under ? WAY_WORTH[subject.under] : remote ? 1.5 : 1;
const worth = (list: JobList) =>
  list.place ? Math.min(list.total, ENOUGH) * list.place.weight * wayWorth(list) : ENOUGH * 10;
const HAD_WORTH = 1.5;

const placedIn = ({ under }: Subject, code: string) =>
  !under || (listCountry(code)?.weight ?? 0) >= (under === "startups" ? 0.8 : 1);
const citiesFor = ({ slug, under }: Subject, remote: boolean) =>
  !remote && !under && slug !== "startups";
// "Jobs" with no place is the hub (/jobs), startups' jobs are /startup-jobs.
const ONLY_IN_PLACES = new Set(["in", "startups"]);

export type FoundList = JobList & { jobs: Int32Array };

export function sameShare(a: Int32Array, b: Int32Array): number {
  let both = 0;
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    const [x, y] = [a[i]!, b[j]!];
    if (x === y) both++;
    if (x <= y) i++;
    if (y <= x) j++;
  }
  return both / (a.length + b.length - both || 1);
}

const WAYS = { "visa-sponsorship": 3, startups: 4 };
const width = ({ place, remote, subject }: JobList) =>
  (place ? (place.kind === "country" ? 5 : 10) : 0) +
  (subject.slug === "in" ? 0 : subject.under ? WAYS[subject.under] : remote ? 2 : 1);

function withoutRepeats(found: readonly FoundList[], had: ReadonlySet<string>) {
  const everywhere = new Map(
    found.flatMap(({ path, subject, total }) => (path === subject.slug ? [[path, total]] : [])),
  );
  const kept = new Map<string, FoundList>();
  const at = new Map<string, FoundList[]>();
  const instead = new Map<string, string>();
  for (const list of [...found].sort(
    (a, b) =>
      width(a) - width(b) ||
      (everywhere.get(b.subject.slug) ?? 0) - (everywhere.get(a.subject.slug) ?? 0) ||
      (a.path < b.path ? -1 : 1),
  )) {
    const most = had.has(list.path) ? SAME_JOBS_AT_MOST : SAME_JOBS_FOR_A_LIST;
    const { place, subject, remote } = list;
    const beside = at.get(place?.slug ?? "") ?? [];
    const wider = place
      ? [null, countryPlace(place.country)].flatMap(
          (where) => kept.get(listOf(subject, remote, where, 0).path) ?? [],
        )
      : [];
    const same = [...wider, ...beside].find(
      ({ jobs }) =>
        Math.min(jobs.length, list.jobs.length) >= most * Math.max(jobs.length, list.jobs.length) &&
        sameShare(jobs, list.jobs) >= most,
    );
    if (same) {
      instead.set(list.path, same.path);
      continue;
    }
    kept.set(list.path, list);
    beside.push(list);
    at.set(place?.slug ?? "", beside);
  }
  return { kept: [...kept.values()], instead };
}

export async function chooseLists(
  countOf: CountOf,
  { had = new Set<string>(), max = MAX_LISTS }: { had?: ReadonlySet<string>; max?: number } = {},
): Promise<{ lists: FoundList[]; instead: ReadonlyMap<string, string> }> {
  const asked = [
    ...KIND_SUBJECTS.map((subject) => ({ subject, remote: false })),
    ...ROLE_SUBJECTS.flatMap((subject) => [
      { subject, remote: false },
      { subject, remote: true },
    ]),
    ...UNDER_SUBJECTS.map((subject) => ({ subject, remote: false })),
  ];
  const byPath = new Map<string, FoundList>();
  for (const { subject, remote } of asked) {
    const counts = await countOf(listOf(subject, remote, null, 0).params);
    const add = (place: ListPlace | null, jobs: Int32Array) => {
      const list = { ...listOf(subject, remote, place, jobs.length), jobs };
      const least = had.has(list.path) ? JOBS_TO_KEEP_A_LIST : JOBS_FOR_A_LIST;
      if (jobs.length >= least && !byPath.has(list.path)) byPath.set(list.path, list);
    };
    if (!ONLY_IN_PLACES.has(subject.slug) || subject.under) add(null, counts.jobs);
    for (const { code, jobs } of counts.countries) {
      const place = placedIn(subject, code) ? countryPlace(code) : null;
      if (place) add(place, jobs);
    }
    for (const { city, jobs } of citiesFor(subject, remote || subject.slug === "remote")
      ? counts.cities
      : []) {
      const place = cityPlace(city);
      if (place) add(place, jobs);
    }
  }
  const { kept, instead } = withoutRepeats([...byPath.values()], had);
  const rank = (list: JobList) => worth(list) * (had.has(list.path) ? HAD_WORTH : 1);
  return {
    lists: kept
      .sort((a, b) => rank(b) - rank(a) || b.total - a.total || (a.path < b.path ? -1 : 1))
      .slice(0, max),
    instead,
  };
}

export function listInstead(
  page: string,
  live: ReadonlySet<string>,
  instead: ReadonlyMap<string, string> = new Map(),
): string | null {
  const list = listAt(page);
  const country = list?.place ? countryPlace(list.place.country) : null;
  const plain = list && ROLE_SUBJECTS.find(({ slug }) => slug === list.subject.slug);
  const closest = [
    instead.get(page),
    ...(list
      ? [country, null].map((place) => listOf(list.subject, list.remote, place, 0).path)
      : []),
    ...(plain ? [country, null].map((place) => listOf(plain, false, place, 0).path) : []),
    page.split("/")[0],
  ];
  return closest.find((path) => path && path !== page && live.has(path)) ?? null;
}

const countryRank = new Map(LIST_COUNTRIES.map(({ code }, at) => [code, at]));
export const byPlaceWorth = (a: JobList, b: JobList) =>
  (b.place?.weight ?? 0) - (a.place?.weight ?? 0) ||
  (countryRank.get(a.place?.country ?? "") ?? 99) -
    (countryRank.get(b.place?.country ?? "") ?? 99) ||
  b.total - a.total;
