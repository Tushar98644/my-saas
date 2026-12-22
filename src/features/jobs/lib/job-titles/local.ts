import WORDS from "@/data/job-titles/local.json";
import type { TitleKind } from "@/features/jobs/lib/match/match";
import type { RoleFamily } from "@/features/jobs/lib/types";
import { foldCase } from "@/features/tailor/lib/tokens";
import { ENDINGS, GENDER, SPLIT } from "./translate";

// The last chance for a title in another European language: the words there that alone name a job, each with a broad
// occupation. A leading "-" also reads the end of a longer word ("-fahrer" in "Staplerfahrer"), "--" only that. One table
// for every language, as no word in it means another job elsewhere.

const TOKEN = /[\p{L}\p{N}]+/gu;
const fold = (text: string) => foldCase(text).replaceAll("ß", "ss");
const tokens = (text: string) => fold(text).match(TOKEN) ?? [];

const WHOLE = new Map<string, TitleKind>();
const ENDS = new Map<string, TitleKind>();
let longest = 1;
let longestEnd = 1;
for (const { code, family = null, words } of WORDS as {
  code: string;
  family?: RoleFamily;
  words: string;
}[])
  for (const word of words.split(", ")) {
    const key = tokens(word).join(" ");
    const kind = { family, occupation: code };
    if (!word.startsWith("--") && !WHOLE.has(key)) WHOLE.set(key, kind);
    longest = Math.max(longest, key.split(" ").length);
    if (word.startsWith("-")) {
      ENDS.set(key, kind);
      longestEnd = Math.max(longestEnd, key.length);
    }
  }

// A doctorate in German, sales or a health campaign elsewhere.
const PHD = "promotion";
const GERMAN =
  /(?<!\p{L})(?:im|zum|zur|für|und|der|die|das|mit|von|eine[rs]?|\p{L}*wissenschaft\p{L}*)(?!\p{L})/iu;

// What follows is where or for whom the job is: "Verkäufer für Bäckerei", "Montör till Volvo".
const JOINS = new Set(
  (
    "till til hos på pa for för fur inom vid i in im am an bei zur zum als mit und med och og sökes sokes søkes søges voor bij op met als naar chez pour sur au aux " +
    "para em na no nos per presso dla do w we pro v ve z ze"
  ).split(" "),
);
const SHORTEST_END = 4;

function endOf(word: string): TitleKind | undefined {
  for (let size = Math.min(longestEnd, word.length - 2); size >= SHORTEST_END; size--) {
    const kind = ENDS.get(word.slice(-size));
    if (kind) return kind;
  }
  return undefined;
}

// The first piece of the title that names a job; in a piece, the word that ends last, the longer at a tie.
export function localKind(title: string): TitleKind | null {
  for (const part of title.toLowerCase().replace(GENDER, " ").replace(ENDINGS, "").split(SPLIT)) {
    const words = tokens(part);
    let from = 0;
    for (let at = 0; at <= words.length; at++) {
      if (at < words.length && !JOINS.has(words[at]!)) continue;
      for (let end = at; end > from; end--) {
        for (let start = Math.max(from, end - longest); start < end; start++) {
          const kind = WHOLE.get(words.slice(start, end).join(" "));
          if (kind && (words[start] !== PHD || GERMAN.test(title))) return kind;
        }
        const kind = endOf(words[end - 1]!);
        if (kind) return kind;
      }
      from = at + 1;
    }
  }
  return null;
}
