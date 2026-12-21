// The match score in the reader's words.
import { fmt } from "@/i18n/format";
import { formatFor, type Format } from "@/i18n/intl";
import matchCheckEn from "@/i18n/messages/en/match-check";
import type { MatchCheckMessages } from "./copy";
import type { DegreeFact, MatchScore, PartNote, ScoreFix, ScorePart, YearsFact } from "./score";

const english = () => formatFor("en");

export function partLabel(part: ScorePart, t: MatchCheckMessages = matchCheckEn): string {
  const labels = t.score.parts;
  if (part.key === "must" && part.note.kind === "skills" && part.note.all) return labels.all;
  return labels[part.key];
}

function yearsNote(fact: YearsFact, t: MatchCheckMessages, format: Format): string {
  const notes = t.score.notes;
  if (fact.kind === "noDates") return fmt(notes.noDates, { ask: fact.ask.text });
  // Years to one decimal place, so "about 3.5 years" and "about 9 years".
  const have = Math.round(fact.have * 10) / 10;
  return fmt(notes.years, { ask: fact.ask.text, have: format.plural(t.score.years, have) });
}

function degreeNote(fact: DegreeFact, t: MatchCheckMessages): string {
  const { notes, degrees } = t.score;
  const ask = degrees[fact.ask.level];
  if (fact.fit === "met") return fmt(notes.degreeMet, { ask, have: degrees[fact.have ?? "any"] });
  if (fact.ask.equivalent) return fmt(notes.degreeEquivalent, { ask });
  if (fact.fit === "unclear") return fmt(notes.degreeUnclear, { ask });
  return fmt(notes.degreeMissing, { ask });
}

export function partNote(
  note: PartNote,
  t: MatchCheckMessages = matchCheckEn,
  format: Format = english(),
): string {
  const notes = t.score.notes;
  const n = (value: number) => format.number(value);
  switch (note.kind) {
    case "skills":
      return fmt(notes.skills, { found: n(note.found), total: n(note.total) });
    case "shown":
      return fmt(notes.shown, { shown: n(note.shown), found: n(note.found) });
    case "title":
      if (note.fit === "full")
        return fmt(notes.titleFull, { post: note.post, mine: note.mine ?? "" });
      if (note.fit === "partial") {
        return fmt(notes.titlePartial, { post: note.post, mine: note.mine ?? "" });
      }
      return fmt(notes.titleNone, { post: note.post });
    case "noResumeTitle":
      return notes.noResumeTitle;
    case "experience":
      return [
        note.years ? yearsNote(note.years, t, format) : null,
        note.degree ? degreeNote(note.degree, t) : null,
      ]
        .filter(Boolean)
        .join(". ");
    case "file":
      return fmt(notes.file, { passed: n(note.passed), total: n(note.total) });
    case "place":
      return note.fit === "remote"
        ? notes.remote
        : fmt(notes.place, { post: note.post, mine: note.mine });
    default:
      return notes[note.kind];
  }
}

export function fixText(fix: ScoreFix, t: MatchCheckMessages = matchCheckEn): string {
  const fixes = t.score.fixes;
  switch (fix.kind) {
    case "add":
    case "show":
      return fmt(fixes[fix.kind], { skill: fix.skill });
    case "title":
      return fmt(fixes.title, { title: fix.title });
    case "degree":
      return fmt(fixes.degree, { level: t.score.degrees[fix.level] });
    case "place":
      return fmt(fixes.place, { place: fix.place });
    case "file":
      return fix.text;
  }
}

export function scoreLabel(
  score: Pick<MatchScore, "score" | "band">,
  t: MatchCheckMessages = matchCheckEn,
  format: Format = english(),
): string {
  return fmt(t.score.label, { score: format.number(score.score), band: t.score.bands[score.band] });
}
