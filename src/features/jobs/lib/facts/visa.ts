import { fmt } from "@/i18n/format";
import englishWords from "@/data/texts/en/match-reasons.json";
import type { WorkRegion } from "@/features/eligibility/lib/profile";
import { foldCase } from "@/features/tailor/lib/tokens";

// Never "will sponsor you": a licence or past petitions show the company can, not that it will.

export type VisaFacts = {
  ukSponsor: boolean;
  h1bYear: number | null;
};

const H1B_RECENT_YEARS = 4;

const LEGAL_SUFFIX =
  /\b(?:inc|incorporated|llc|l\.l\.c|ltd|limited|plc|corp|corporation|co|company|gmbh|ag|sa|sas|bv|b\.v|lp|llp|pbc|pty|uk)\b\.?/g;

export function companyKey(name: string): string {
  return foldCase(name)
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}\s.]/gu, " ")
    .replace(LEGAL_SUFFIX, " ")
    .replace(/\./g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function fiscalYearOf(now: number): number {
  const date = new Date(now);
  // The US fiscal year starts on 1 October.
  return date.getUTCFullYear() + (date.getUTCMonth() >= 9 ? 1 : 0);
}

function recentH1b(facts: VisaFacts, now: number): boolean {
  return facts.h1bYear !== null && fiscalYearOf(now) - facts.h1bYear <= H1B_RECENT_YEARS;
}

export function visaLines(
  facts: VisaFacts | null,
  now: number,
  words: (typeof englishWords)["visa"] = englishWords.visa,
): string[] {
  if (!facts) return [];
  const lines: string[] = [];
  if (facts.ukSponsor) lines.push(words.ukSponsor);
  if (facts.h1bYear !== null && recentH1b(facts, now))
    lines.push(fmt(words.h1b, { year: facts.h1bYear }));
  return lines;
}

export function sponsorRegions(facts: VisaFacts | null, now: number): WorkRegion[] {
  if (!facts) return [];
  const regions: WorkRegion[] = [];
  if (facts.ukSponsor) regions.push("uk");
  if (recentH1b(facts, now)) regions.push("us");
  return regions;
}
