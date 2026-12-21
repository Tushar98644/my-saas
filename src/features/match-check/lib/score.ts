// The match score: points from checks Otto can make, scaled to 100 over the parts that apply.
import type { DegreeAsk, DegreeFit, DegreeLevel, YearsAsk } from "./asks";
import type { MatchRow } from "./check";
import type { PlaceFit } from "./place";
import type { TitleFit } from "./title";

export const PART_KEYS = ["must", "shown", "nice", "title", "experience", "file", "place"] as const;
export type PartKey = (typeof PART_KEYS)[number];

export const PART_MAX: Record<PartKey, number> = {
  must: 40,
  shown: 15,
  nice: 10,
  title: 10,
  experience: 10,
  file: 10,
  place: 5,
};

export type ScoreRow = Pick<MatchRow, "term" | "importance" | "status">;

export type TitleFact =
  | { kind: "judged"; post: string; fit: TitleFit; mine: string | null }
  | { kind: "noPost" }
  | { kind: "noResume"; post: string };

export type YearsFact =
  { kind: "judged"; ask: YearsAsk; have: number } | { kind: "noDates"; ask: YearsAsk };

export type DegreeFact = { ask: DegreeAsk; fit: DegreeFit; have: DegreeLevel | null };

export type FileCheckFact = { id: string; status: "pass" | "warn" | "fail"; fix: string | null };

export type PlaceFact = { fit: PlaceFit; post: string; mine: string };

export type ScoreFacts = {
  rows: readonly ScoreRow[];
  sorted: boolean;
  title: TitleFact;
  years: YearsFact | null;
  degree: DegreeFact | null;
  file: readonly FileCheckFact[] | null;
  place: PlaceFact | null;
};

// Why a part got its points, or why it was left out; score-copy.ts puts it in words.
export type PartNote =
  | { kind: "skills"; found: number; total: number; all: boolean }
  | { kind: "noMust" }
  | { kind: "shown"; shown: number; found: number }
  | { kind: "noneFound" }
  | { kind: "noNice" }
  | { kind: "title"; fit: TitleFit; post: string; mine: string | null }
  | { kind: "noPostTitle" }
  | { kind: "noResumeTitle"; post: string }
  | { kind: "experience"; years: YearsFact | null; degree: DegreeFact | null }
  | { kind: "notAsked" }
  | { kind: "file"; passed: number; total: number }
  | { kind: "pasted" }
  | { kind: "place"; fit: PlaceFit; post: string; mine: string }
  | { kind: "noPlace" };

export type ScorePart = { key: PartKey; max: number; got: number | null; note: PartNote };

export type ScoreFix =
  | { kind: "add"; skill: string; points: number }
  | { kind: "show"; skill: string; points: number }
  | { kind: "title"; title: string; points: number }
  | { kind: "degree"; level: DegreeLevel; points: number }
  | { kind: "place"; place: string; points: number }
  | { kind: "file"; text: string; points: number };

export type ScoreBand = "strong" | "close" | "gaps";

export type MatchScore = {
  score: number;
  band: ScoreBand;
  got: number;
  max: number;
  parts: ScorePart[];
  fixes: ScoreFix[];
};

export const MAX_FIXES = 5;
const FILE_WARN_SHARE = 0.5;

const share = (part: number, whole: number) => (whole > 0 ? part / whole : 0);
const points = (key: PartKey, fraction: number) =>
  Math.round(PART_MAX[key] * Math.min(Math.max(fraction, 0), 1));
const found = (row: ScoreRow) => row.status !== "missing";

function skillsPart(key: "must" | "nice", rows: readonly ScoreRow[], all: boolean): ScorePart {
  if (rows.length === 0) {
    return {
      key,
      max: PART_MAX[key],
      got: null,
      note: { kind: key === "must" ? "noMust" : "noNice" },
    };
  }
  const hits = rows.filter(found).length;
  return {
    key,
    max: PART_MAX[key],
    got: points(key, share(hits, rows.length)),
    note: { kind: "skills", found: hits, total: rows.length, all },
  };
}

function shownPart(rows: readonly ScoreRow[]): ScorePart {
  const hits = rows.filter(found);
  const shown = hits.filter((row) => row.status === "shown").length;
  if (hits.length === 0)
    return { key: "shown", max: PART_MAX.shown, got: null, note: { kind: "noneFound" } };
  return {
    key: "shown",
    max: PART_MAX.shown,
    got: points("shown", share(shown, hits.length)),
    note: { kind: "shown", shown, found: hits.length },
  };
}

const TITLE_SHARE: Record<TitleFit, number> = { full: 1, partial: 0.5, none: 0 };

function titlePart(fact: TitleFact): ScorePart {
  const base = { key: "title" as const, max: PART_MAX.title };
  if (fact.kind === "noPost") return { ...base, got: null, note: { kind: "noPostTitle" } };
  if (fact.kind === "noResume")
    return { ...base, got: null, note: { kind: "noResumeTitle", post: fact.post } };
  return {
    ...base,
    got: points("title", TITLE_SHARE[fact.fit]),
    note: { kind: "title", fit: fact.fit, post: fact.post, mine: fact.mine },
  };
}

// Years and degree share the part; one that can't be judged leaves the other with all of it.
function experiencePart(years: YearsFact | null, degree: DegreeFact | null): ScorePart {
  const base = { key: "experience" as const, max: PART_MAX.experience };
  if (!years && !degree) return { ...base, got: null, note: { kind: "notAsked" } };
  const shares: number[] = [];
  if (years?.kind === "judged") shares.push(Math.min(share(years.have, years.ask.min), 1));
  if (degree?.fit === "met") shares.push(1);
  else if (degree?.fit === "missing" && !degree.ask.equivalent) shares.push(0);
  const note: PartNote = { kind: "experience", years, degree };
  if (shares.length === 0) return { ...base, got: null, note };
  return {
    ...base,
    got: points(
      "experience",
      share(
        shares.reduce((a, b) => a + b, 0),
        shares.length,
      ),
    ),
    note,
  };
}

function filePart(checks: readonly FileCheckFact[] | null): ScorePart {
  const base = { key: "file" as const, max: PART_MAX.file };
  if (!checks || checks.length === 0) return { ...base, got: null, note: { kind: "pasted" } };
  const passed = checks.filter((check) => check.status === "pass").length;
  const warned = checks.filter((check) => check.status === "warn").length;
  return {
    ...base,
    got: points("file", share(passed + warned * FILE_WARN_SHARE, checks.length)),
    note: { kind: "file", passed, total: checks.length },
  };
}

function placePart(fact: PlaceFact | null): ScorePart {
  const base = { key: "place" as const, max: PART_MAX.place };
  if (!fact) return { ...base, got: null, note: { kind: "noPlace" } };
  return {
    ...base,
    got: fact.fit === "different" ? 0 : PART_MAX.place,
    note: { kind: "place", ...fact },
  };
}

export function scoreParts(facts: ScoreFacts): ScorePart[] {
  const must = facts.sorted ? facts.rows.filter((row) => row.importance === "must") : facts.rows;
  const nice = facts.sorted ? facts.rows.filter((row) => row.importance !== "must") : [];
  return [
    skillsPart("must", must, !facts.sorted),
    shownPart(facts.rows),
    skillsPart("nice", nice, false),
    titlePart(facts.title),
    experiencePart(facts.years, facts.degree),
    filePart(facts.file),
    placePart(facts.place),
  ];
}

export function bandOf(score: number): ScoreBand {
  if (score >= 80) return "strong";
  if (score >= 60) return "close";
  return "gaps";
}

type Total = { score: number; got: number; max: number; parts: ScorePart[] };

function total(facts: ScoreFacts): Total | null {
  // Without a single skill to look for, the rest is too little to score.
  if (facts.rows.length === 0) return null;
  const parts = scoreParts(facts);
  const judged = parts.filter((part) => part.got !== null);
  const got = judged.reduce((sum, part) => sum + (part.got ?? 0), 0);
  const max = judged.reduce((sum, part) => sum + part.max, 0);
  return { score: max > 0 ? Math.round((got * 100) / max) : 0, got, max, parts };
}

type FixChange = ScoreFix extends infer Fix
  ? Fix extends ScoreFix
    ? Omit<Fix, "points">
    : never
  : never;
type Candidate = { fix: FixChange; facts: ScoreFacts };

const withRow = (facts: ScoreFacts, index: number): ScoreFacts => ({
  ...facts,
  rows: facts.rows.map((row, at) => (at === index ? { ...row, status: "shown" } : row)),
});

function candidates(facts: ScoreFacts): Candidate[] {
  const out: Candidate[] = [];
  facts.rows.forEach((row, index) => {
    if (row.status === "shown") return;
    const kind = row.status === "missing" ? "add" : "show";
    out.push({ fix: { kind, skill: row.term }, facts: withRow(facts, index) });
  });
  const { title, degree, place, file } = facts;
  // Only for the same kind of job: telling a designer to call themselves a backend engineer is no fix.
  if (title.kind === "judged" && title.fit === "partial") {
    out.push({
      fix: { kind: "title", title: title.post },
      facts: { ...facts, title: { ...title, fit: "full" } },
    });
  }
  if (degree?.fit === "missing" && !degree.ask.equivalent) {
    out.push({
      fix: { kind: "degree", level: degree.ask.level },
      facts: { ...facts, degree: { ...degree, fit: "met" } },
    });
  }
  if (place?.fit === "different") {
    out.push({
      fix: { kind: "place", place: place.post },
      facts: { ...facts, place: { ...place, fit: "same" } },
    });
  }
  file?.forEach((check, index) => {
    if (check.status === "pass" || !check.fix) return;
    out.push({
      fix: { kind: "file", text: check.fix },
      facts: {
        ...facts,
        file: file.map((item, at) => (at === index ? { ...item, status: "pass" } : item)),
      },
    });
  });
  return out;
}

// Each fix is scored by the same model with that one thing changed; the biggest gains come first.
function fixesFor(facts: ScoreFacts, score: number): ScoreFix[] {
  return candidates(facts)
    .map(
      ({ fix, facts: changed }) =>
        ({
          ...fix,
          points: (total(changed)?.score ?? score) - score,
        }) as ScoreFix,
    )
    .filter((fix) => fix.points > 0)
    .sort((a, b) => b.points - a.points)
    .slice(0, MAX_FIXES);
}

export function matchScore(facts: ScoreFacts): MatchScore | null {
  const result = total(facts);
  if (!result || result.max === 0) return null;
  return {
    ...result,
    band: bandOf(result.score),
    fixes: fixesFor(facts, result.score),
  };
}
