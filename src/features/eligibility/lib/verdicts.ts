import { offsetMinutes } from "@/lib/day-start";
import { placeContains, placeName, rightsRegionOf, type Place } from "./places";
import { REGION_NAMES, type WorkProfile, type WorkRegion } from "./profile";
import { formatHours, formatOffset, gapMinutes, zoneOffset, type TimeRule } from "./time";
import type { EligibilityFinding, EligibilityRule, EligibilityVerdict, ProfileGap } from "./types";

export type Source = "post" | "location";
export type Unit = { text: string; quote: string };
// moves: the claim's own words offer relocation.
export type Claim = { places: Place[]; quote: string; source: Source; moves: boolean };
// What a rights line says besides its places: where you live, a visa's country, permanent residence.
export type RightsUnit = {
  quote: string;
  home: boolean;
  visa: WorkRegion | null;
  permanent: boolean;
};

export type Context = {
  profile: WorkProfile | null;
  locationPlaces: Place[];
  sponsorOffered: boolean;
  relocation: boolean;
  remote: boolean;
  onSite: boolean;
  worksFromHome?: string;
  sponsorRegions?: readonly WorkRegion[];
};

export type CheckOptions = {
  now: number;
  deviceTimeZone?: string;
  sponsorRegions?: readonly WorkRegion[];
};

const REGISTER_NAMES: Record<WorkRegion, string> = {
  uk: "is listed as a UK visa sponsor",
  us: "has had H-1B visa petitions approved",
  eu: "is listed as a visa sponsor",
  ca: "is listed as a visa sponsor",
};

function listedSponsor(regions: readonly WorkRegion[], context: Context): WorkRegion | null {
  return regions.find((region) => context.sponsorRegions?.includes(region)) ?? null;
}

function listPlaces(places: Place[]): string {
  const names = [...new Set(places.map(placeName))];
  if (names.length <= 2) return names.join(" or ");
  return `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`;
}

export const homeName = (code: string) => placeName({ kind: "country", code });

function finding(
  rule: EligibilityRule,
  verdict: EligibilityVerdict,
  note: string,
  quote: string,
  extra: { source?: Source; gap?: ProfileGap } = {},
): EligibilityFinding {
  return {
    rule,
    verdict,
    note,
    quote,
    source: extra.source ?? "post",
    ...(extra.gap ? { gap: extra.gap } : {}),
  };
}

type Mode = "restricted" | "on_site" | "unclear";

function locationVerdict(
  places: Place[],
  mode: Mode,
  claim: Omit<Claim, "places">,
  context: Context,
): EligibilityFinding {
  const { quote, source } = claim;
  const say = (verdict: EligibilityVerdict, note: string, gap?: ProfileGap) =>
    finding("location", verdict, note, quote, { source, gap });
  const country = context.profile?.country ?? "";
  if (!country) {
    return say("check", "Add your country to your work profile to check this.", "country");
  }
  const home = homeName(country);
  const where = listPlaces(places);
  if (mode === "restricted") {
    return claim.moves
      ? say(
          "check",
          `This is for people in ${where}, or willing to move there. You live in ${home}.`,
        )
      : say("blocked", `This is for people in ${where}. You live in ${home}.`);
  }
  if (mode === "unclear") {
    return say("check", `The post lists ${where} and says remote. Ask if they hire from ${home}.`);
  }
  const canWork = places.some((place) => {
    const region = rightsRegionOf(place);
    return region !== null && context.profile?.rights[region] === "authorized";
  });
  if (canWork) {
    return say("check", `The job is in ${where}. You can work there, so it comes down to moving.`);
  }
  if (context.sponsorOffered) {
    return say("check", `The job is in ${where}, and they sponsor visas. You'd need to move.`);
  }
  const listed = listedSponsor(
    places.flatMap((place) => rightsRegionOf(place) ?? []),
    context,
  );
  if (listed) {
    return say(
      "check",
      `The job is in ${where}, and the company ${REGISTER_NAMES[listed]}. Ask whether they'd sponsor you before you apply.`,
    );
  }
  if (context.relocation) {
    return say(
      "check",
      `The job is in ${where}, and the post mentions relocation. Ask if they'd move you.`,
    );
  }
  return say("blocked", `The job is in ${where}, and it isn't remote.`);
}

export function locationFinding(
  restricted: Claim[],
  field: Claim | null,
  anywhere: Claim | null,
  context: Context,
): EligibilityFinding | null {
  const country = context.profile?.country ?? "";
  const first = restricted[0];
  if (first) {
    const covering = country
      ? restricted.find((claim) => claim.places.some((place) => placeContains(place, country)))
      : undefined;
    if (covering) {
      return finding(
        "location",
        "ok",
        `You live in ${homeName(country)}, which this covers.`,
        covering.quote,
        { source: covering.source },
      );
    }
    const places = restricted.flatMap((claim) => claim.places);
    return locationVerdict(places, context.onSite ? "on_site" : "restricted", first, context);
  }
  if (field && country && field.places.some((place) => placeContains(place, country))) {
    return finding(
      "location",
      "ok",
      `You live in ${homeName(country)}, which this covers.`,
      field.quote,
      { source: field.source },
    );
  }
  if (field && (context.onSite || !context.remote))
    return locationVerdict(field.places, "on_site", field, context);
  if (anywhere) {
    return finding("location", "ok", "The post says you can work from anywhere.", anywhere.quote, {
      source: anywhere.source,
    });
  }
  return field ? locationVerdict(field.places, "unclear", field, context) : null;
}

function regionsFor(
  places: Place[],
  hint: WorkRegion | null,
  context: Context,
): { regions: WorkRegion[]; named: Place | null } {
  const own = [...new Set(places.flatMap((place) => rightsRegionOf(place) ?? []))];
  if (own.length > 0) return { regions: own, named: null };
  if (hint) return { regions: [hint], named: null };
  if (places[0]) return { regions: [], named: places[0] };
  const fromLocation = [
    ...new Set(context.locationPlaces.flatMap((place) => rightsRegionOf(place) ?? [])),
  ];
  return { regions: fromLocation, named: context.locationPlaces[0] ?? null };
}

type RightsRule = "authorization" | "sponsorship" | "citizenship";

export function rightsVerdict(
  kind: RightsRule,
  unit: RightsUnit,
  places: Place[],
  context: Context,
): EligibilityFinding {
  const rule = kind === "sponsorship" ? "sponsorship" : "authorization";
  const { quote } = unit;
  const say = (verdict: EligibilityVerdict, note: string, gap?: ProfileGap) =>
    finding(rule, verdict, note, quote, { gap });
  if (kind !== "citizenship" && places.length === 0 && unit.home) {
    const country = context.profile?.country ?? "";
    const home = country ? homeName(country) : "";
    const note =
      kind === "sponsorship"
        ? `They don't sponsor visas, but you'd work from ${home}, where you live.`
        : `They ask for the right to work where you live, in ${home}.`;
    return country
      ? say("ok", note)
      : say("check", "Add your country to your work profile to check this.", "country");
  }
  const { regions, named } = regionsFor(places, unit.visa, context);
  const what = unit.permanent ? "citizenship or permanent residence" : "citizenship";
  const [first] = regions;
  if (!first && context.worksFromHome && kind !== "citizenship") {
    const home = context.worksFromHome;
    return kind === "sponsorship"
      ? say("ok", `They don't sponsor visas, but you'd work from ${home}, where you live.`)
      : say("ok", `You'd work from ${home}, where you live.`);
  }
  if (!first) {
    const note = named
      ? `Your work profile covers the US, UK, EU and Canada, so check ${placeName(named)} yourself.`
      : kind === "sponsorship"
        ? "They don't sponsor visas. Check which country this covers."
        : kind === "citizenship"
          ? `They ask for ${what}. Check which country they mean.`
          : "Check which country they mean.";
    return say("check", note);
  }
  const rights = context.profile?.rights;
  const authorized = regions.find((region) => rights?.[region] === "authorized");
  const unanswered = regions.find((region) => (rights?.[region] ?? null) === null);
  if (kind === "citizenship") {
    if (authorized) {
      return say(
        "check",
        `They ask for ${what} in ${REGION_NAMES[authorized]}, not just the right to work. Check that you have it.`,
      );
    }
    if (unanswered)
      return say(
        "check",
        `Add whether you can work in ${REGION_NAMES[unanswered]} to your work profile.`,
        "rights",
      );
    return say(
      "blocked",
      `They ask for ${what}, and you said you'd need a visa for ${REGION_NAMES[first]}.`,
    );
  }
  if (authorized) {
    return kind === "sponsorship"
      ? say(
          "ok",
          `They don't sponsor visas, but you said you don't need one for ${REGION_NAMES[authorized]}.`,
        )
      : say("ok", `You said you can work in ${REGION_NAMES[authorized]}.`);
  }
  if (unanswered) {
    const where = REGION_NAMES[unanswered];
    const note =
      kind === "sponsorship"
        ? `Add whether you'd need a visa for ${where} to your work profile.`
        : `Add whether you can work in ${where} to your work profile.`;
    return say("check", note, "rights");
  }
  const where = REGION_NAMES[first];
  if (kind === "sponsorship")
    return say("blocked", `They don't sponsor visas, and you said you'd need one for ${where}.`);
  if (context.sponsorOffered)
    return say(
      "check",
      `You'd need a visa for ${where}, and the post mentions sponsorship. Ask before you apply.`,
    );
  const listed = listedSponsor(regions, context);
  return listed
    ? say(
        "check",
        `You'd need a visa for ${where}, and the company ${REGISTER_NAMES[listed]}. Ask before you apply.`,
      )
    : say("blocked", `You said you'd need a visa to work in ${where}.`);
}

export function sponsorOfferVerdict(
  unit: RightsUnit,
  places: Place[],
  context: Context,
): EligibilityFinding {
  const { regions } = regionsFor(places, unit.visa, context);
  const needs = regions.find((region) => context.profile?.rights[region] === "sponsorship");
  const note = needs
    ? `They sponsor visas, and you said you'd need one for ${REGION_NAMES[needs]}.`
    : "The post says they can sponsor a visa.";
  return finding("sponsorship", "ok", note, unit.quote);
}

export function timeVerdict(
  rule: TimeRule,
  quote: string,
  profile: WorkProfile | null,
  options: CheckOptions,
): EligibilityFinding {
  const say = (verdict: EligibilityVerdict, note: string, gap?: ProfileGap) =>
    finding("time_zone", verdict, note, quote, { gap });
  const zone = profile?.timeZone || options.deviceTimeZone || "";
  const mine = zone ? offsetMinutes(zone, options.now) : null;
  if (mine === null) {
    return say("check", "Add your time zone to your work profile to check this.", "time_zone");
  }
  const you = profile?.timeZone
    ? `You're on ${formatOffset(mine)}`
    : `This device is on ${formatOffset(mine)}`;
  const at = options.now;
  if (rule.kind === "range") {
    const min = zoneOffset(rule.min, at) ?? 0;
    const max = zoneOffset(rule.max, at) ?? 0;
    if (mine >= min && mine <= max) return say("ok", `${you}, inside ${rule.label}.`);
    const distance = Math.min(gapMinutes(mine, min), gapMinutes(mine, max));
    const verdict = distance <= 120 ? "check" : "blocked";
    return say(verdict, `${you}, ${formatHours(distance)} outside ${rule.label}.`);
  }
  if (rule.kind === "within") {
    const gap = gapMinutes(mine, zoneOffset(rule.zone, at) ?? 0);
    return gap <= rule.hours * 60
      ? say(
          "ok",
          `${you}, ${formatHours(gap)} from ${rule.zone.label}. The post allows ${rule.hours}.`,
        )
      : say(
          "blocked",
          `${you}, ${formatHours(gap)} from ${rule.zone.label}. The post asks for ${rule.hours} at most.`,
        );
  }
  if (rule.kind === "overlap") {
    const gap = gapMinutes(mine, zoneOffset(rule.zone, at) ?? 0);
    if (rule.hours === null) {
      return gap <= 180
        ? say(
            "ok",
            `${you}, ${formatHours(gap)} from ${rule.zone.label}, so most of your day overlaps.`,
          )
        : say(
            "check",
            `${you}, ${formatHours(gap)} from ${rule.zone.label}. You'd need to shift your hours.`,
          );
    }
    const shared = Math.max(0, 480 - gap);
    const note = `A 9 to 5 day gives you ${formatHours(shared)} of overlap with ${rule.zone.label}. They ask for ${rule.hours}.`;
    return shared >= rule.hours * 60
      ? say("ok", note)
      : say("check", `${note} You'd need to shift your hours.`);
  }
  let closest = Number.POSITIVE_INFINITY;
  let label = "";
  for (const target of rule.zones) {
    const gap = gapMinutes(mine, zoneOffset(target, at) ?? 0);
    if (gap < closest) {
      closest = gap;
      label = target.label;
    }
  }
  const verdict = closest <= 60 ? "ok" : closest <= 180 ? "check" : "blocked";
  return say(verdict, `${you}, ${formatHours(closest)} from ${label}.`);
}

export function workTypeVerdict(
  fullTime: boolean,
  contract: boolean,
  quote: string,
  profile: WorkProfile,
): EligibilityFinding {
  const fits = (fullTime && profile.fullTime) || (contract && profile.contract);
  const kind =
    fullTime && contract ? "full-time or contract" : fullTime ? "full-time" : "a contract role";
  if (fits) return finding("work_type", "ok", `It's ${kind}, which you're open to.`, quote);
  const yours = profile.fullTime ? "full-time only" : "contract only";
  return finding("work_type", "check", `It's ${kind}. Your work profile says ${yours}.`, quote);
}
