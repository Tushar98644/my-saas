import { fmt } from "@/i18n/format";
import matchCheckEn from "@/i18n/messages/en/match-check";
import type { Translation } from "@/i18n/types";
import type { TailorRequirement } from "@/lib/ai/types";
import { extraSectionTitle, visibleResume } from "@/features/resume/lib/ops";
import type { Resume } from "@/features/resume/lib/schema";
import { findTerm } from "@/features/tailor/lib/keywords";
import { screenerRows } from "@/features/tailor/lib/requirements";
import { resumeFacts, scoreFacts, type JobFacts } from "./facts";
import { readPost, type Importance, type PostRead, type PostTerm } from "./post";
import { matchScore, type MatchScore } from "./score";

export type MatchStatus = "shown" | "listed" | "missing";

export type MatchWhere = { place: string; text: string };

export type MatchRow = {
  id: string;
  term: string;
  importance: Importance;
  status: MatchStatus;
  where: MatchWhere | null;
};

export type MatchCount = { found: number; total: number };

export type MatchCheck = {
  rows: MatchRow[];
  total: number;
  found: number;
  shown: number;
  listed: number;
  must: MatchCount;
  nice: MatchCount;
  sorted: boolean;
  asks: string[];
};

export type MatchLine = MatchWhere & { shown: boolean };

type Found = Pick<MatchRow, "status" | "where">;

const LINE_CHARS = 200;
const MISSING: Found = { status: "missing", where: null };

function joined(parts: readonly (string | undefined)[], separator: string): string {
  return parts
    .map((part) => part?.trim() ?? "")
    .filter(Boolean)
    .join(separator);
}

// Shown lines are searched first, so a skill that is both listed and used counts as used.
export function findInLines(terms: readonly string[], lines: readonly MatchLine[]): Found {
  for (const shown of [true, false]) {
    for (const line of lines) {
      if (line.shown !== shown) continue;
      for (const term of terms) {
        const match = findTerm(line.text, term);
        if (!match.found) continue;
        const text = line.text.length > LINE_CHARS ? match.evidence : line.text;
        return { status: shown ? "shown" : "listed", where: { place: line.place, text } };
      }
    }
  }
  return MISSING;
}

function rowId(index: number): string {
  return `m${index + 1}`;
}

function count(rows: readonly MatchRow[], importance: Importance): MatchCount {
  const group = rows.filter((row) => row.importance === importance);
  return { found: group.filter((row) => row.status !== "missing").length, total: group.length };
}

export function summarize(
  post: PostRead,
  find: (term: PostTerm, index: number) => Found,
): MatchCheck {
  const rows = post.terms.map((term, index): MatchRow => ({
    id: rowId(index),
    term: term.label,
    importance: term.importance,
    ...find(term, index),
  }));
  const shown = rows.filter((row) => row.status === "shown").length;
  const listed = rows.filter((row) => row.status === "listed").length;
  return {
    rows,
    total: rows.length,
    found: shown + listed,
    shown,
    listed,
    must: count(rows, "must"),
    nice: count(rows, "nice"),
    sorted: post.sorted,
    asks: post.asks,
  };
}

// Parts of a resume the screener's own lines skip: project tools and names, and extra sections.
// Where a skill shows, in the reader's words.
export type MatchPlaces = Translation<typeof matchCheckEn.result.places>;

export const ENGLISH_MATCH_PLACES: MatchPlaces = matchCheckEn.result.places;

function extraLines(resume: Resume, places: MatchPlaces): MatchLine[] {
  const lines: MatchLine[] = [];
  const push = (text: string, place: string, shown: boolean) => {
    if (text.trim()) lines.push({ text: text.trim(), place, shown });
  };
  for (const project of resume.projects) {
    push(
      project.tech ?? "",
      fmt(places.tools, { name: project.name.trim() || places.project }),
      false,
    );
    push(project.name, places.projects, false);
  }
  for (const section of resume.extras ?? []) {
    const title = extraSectionTitle(section);
    for (const item of section.items) {
      let position = 0;
      for (const bullet of item.bullets) {
        if (!bullet.text.trim()) continue;
        position += 1;
        const place = fmt(places.line, {
          place: joined([title, item.title], ", "),
          number: position,
        });
        push(bullet.text, place, true);
      }
      // A languages section is where a recruiter looks for a language, so it counts as shown.
      push(
        joined([item.title, item.subtitle, item.detail], ", "),
        title,
        section.kind === "languages",
      );
    }
  }
  return lines;
}

export function matchCheck(
  resume: Resume,
  jobText: string,
  places: MatchPlaces = ENGLISH_MATCH_PLACES,
): MatchCheck {
  return checkPost(resume, readPost(jobText), places);
}

// The studio's resume against a post, with the same score as the free tool (no file checks there).
export function matchCheckWithScore(
  resume: Resume,
  jobText: string,
  places: MatchPlaces = ENGLISH_MATCH_PLACES,
  job: JobFacts = {},
  now = Date.now(),
): { check: MatchCheck; score: MatchScore | null } {
  const post = readPost(jobText);
  const check = checkPost(resume, post, places);
  const score = matchScore(scoreFacts(check, post, jobText, resumeFacts(resume, now), job));
  return { check, score };
}

function checkPost(resume: Resume, post: PostRead, places: MatchPlaces): MatchCheck {
  const visible = visibleResume(resume);
  const requirements = post.terms.map((term, index): TailorRequirement => ({
    id: rowId(index),
    text: term.label,
    importance: term.importance === "must" ? "must" : "nice",
    source: "wording",
    terms: term.terms,
    quote: "",
    ask: "",
  }));
  const proofs = screenerRows(visible, requirements, { places });
  const lines = extraLines(visible, places);
  const shownLines = lines.filter((line) => line.shown);
  return summarize(post, (term, index) => {
    const proof = proofs[index]?.proof;
    if (!proof?.line || proof.status === "missing") return findInLines(term.terms, lines);
    // A skill both listed and used counts as used, wherever the line that uses it is.
    if (proof.status !== "proven") {
      const used = findInLines(term.terms, shownLines);
      if (used.status === "shown") return used;
    }
    return {
      status: proof.status === "proven" ? "shown" : "listed",
      where: { place: proof.line.place, text: proof.line.text },
    };
  });
}
