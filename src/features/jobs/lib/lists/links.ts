import { distanceKm } from "@/features/jobs/lib/geo/cities";
import { cityOfSlug } from "@/features/board/lib/places";
import { listCountry } from "./countries";
import { byPlaceWorth, type JobList } from "./lists";
import { KIND_SUBJECTS, ROLE_SUBJECTS, type Under } from "./subjects";

// Lists follow one another in a ring, so each is linked from several others, however small.

const BEST = 8;
const NEXT = 6;
const BEST_OUTSIDE = 24;
const PILLS = 5;
const NEAR_KM = 100;

export type ListLinks = {
  ways: JobList[];
  cities: JobList[];
  countries: JobList[];
  others: JobList[];
  kinds: JobList[];
};

type Way = "remote" | Under | null;
const isKind = ({ subject }: JobList) => subject.field === "kind";
const wayOf = ({ subject, remote }: JobList): Way =>
  subject.under ??
  (subject.slug === "visa-sponsorship" || subject.slug === "startups"
    ? subject.slug
    : remote
      ? "remote"
      : null);

const order = new Map([...KIND_SUBJECTS, ...ROLE_SUBJECTS].map(({ slug }, at) => [slug, at]));
const byRole = (a: JobList, b: JobList) =>
  order.get(a.subject.slug)! - order.get(b.subject.slug)! || (a.path < b.path ? -1 : 1);
const byPath = (a: JobList, b: JobList) => (a.path < b.path ? -1 : 1);
const byJobs = (a: JobList, b: JobList) => b.total - a.total || byPath(a, b);

function bestAndNext(list: JobList, best: JobList[], ring: JobList[]): JobList[] {
  const at = ring.findIndex(({ path }) => path === list.path);
  const others = best.filter(({ path }) => path !== list.path);
  if (at < 0) return others.slice(0, BEST_OUTSIDE);
  const next = [...ring.slice(at + 1), ...ring.slice(0, at)].slice(0, NEXT);
  return [...new Set([...others.slice(0, BEST), ...next])];
}

const cityOf = ({ place }: JobList) => (place?.kind === "city" ? cityOfSlug(place.slug) : null);

export function linksOf(list: JobList, lists: readonly JobList[]): ListLinks {
  const { subject, remote, place } = list;
  const way = wayOf(list);
  const country = place && listCountry(place.country)?.slug;
  const same = lists.filter(
    (other) =>
      other.subject.slug === subject.slug &&
      other.subject.under === subject.under &&
      other.remote === remote,
  );
  const here = lists.filter((other) => other.place?.slug === place?.slug);
  const at = (slug: string, how: Way, where: string | null | undefined) =>
    lists.find(
      (other) =>
        other.subject.slug === slug &&
        wayOf(other) === how &&
        (other.place?.slug ?? null) === where,
    );

  const inCities = same.filter((other) => other.place?.kind === "city");
  const own = cityOf(list);
  const near = new Set(
    inCities.filter((other) => {
      const city = own && cityOf(other);
      return city && distanceKm(own, city) <= NEAR_KM;
    }),
  );
  const cities = bestAndNext(
    list,
    inCities
      .filter((other) => !place || other.place!.country === place.country)
      .sort((a, b) => Number(near.has(b)) - Number(near.has(a)) || byJobs(a, b)),
    // Country by country: one with few cities can't link each of them often enough.
    [...inCities].sort((a, b) =>
      a.place!.country < b.place!.country
        ? -1
        : a.place!.country > b.place!.country
          ? 1
          : byPath(a, b),
    ),
  );
  const roles = here.filter((other) => !isKind(other) && wayOf(other) === way);
  const inField = (other: JobList) => Number(other.subject.field === subject.field);
  const others = bestAndNext(
    list,
    [...roles].sort((a, b) => inField(b) - inField(a) || byJobs(a, b)),
    [...roles].sort(byRole),
  );
  const ways = isKind(list)
    ? []
    : [
        at(subject.slug, way, null),
        ...(place?.kind === "city" ? [at(subject.slug, way, country)] : []),
        ...([null, "visa-sponsorship", "startups", "remote"] as const)
          .filter((how) => how !== way)
          .map(
            (how) => at(subject.slug, how, place?.slug ?? null) ?? at(subject.slug, how, country),
          ),
      ];
  return {
    ways: distinct(list, ways).slice(0, PILLS),
    cities,
    countries: same
      .filter((other) => other.place?.kind === "country" && other.path !== list.path)
      .sort(byPlaceWorth),
    others,
    kinds: distinct(list, [
      ...(isKind(list) && place ? same.filter((other) => !other.place) : []),
      ...here.filter(isKind).sort(byRole),
    ]),
  };
}

const distinct = (list: JobList, found: readonly (JobList | undefined)[]) =>
  [...new Set(found)].filter(
    (other): other is JobList => other !== undefined && other.path !== list.path,
  );
