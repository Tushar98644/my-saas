import { brotliDecompressSync } from "node:zlib";
import { WORK_KINDS } from "@/features/board/lib/kinds";
import { cjkTitle } from "./cjk";
import { englishTitle } from "./translate";

// The kind of work of a title no rule reads ("Regional Technical Lead", "Schichtleiter"), from a small model that
// learned a million titles the rules do read (scripts/matching/kind-model.ts; docs/matching.md, "Kinds of work"). A
// title becomes its words, pairs of words and groups of letters, each in one of 32,768 buckets with a weight for every
// kind; the kinds of the employer's other jobs speak too. Only the daily build uses it: no server carries the file.

export const BUCKETS = 1 << 15;
// Every kind but "other".
export const MODEL_KINDS = WORK_KINDS.length - 1;
// The weights are kept as whole numbers, six to one.
export const WEIGHT_STEPS = 6;

// Written without spaces: every run of one to four characters is a word of its own.
const UNSPACED =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}]/u;
// "(m/w/d)", "H/F"
const GENDERS =
  /\([^)]*\b[mwfhdxkv]\s*[/|*,]\s*[^)]*\)|\b[mwfhk]\s?\/\s?[mwfhkdvx](?:\s?\/\s?[mwfhkdvx])*\b/giu;

function bucket(text: string, seed: number): number {
  let hash = 0x811c9dc5 ^ seed;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 0x85ebca6b);
  return (hash ^ (hash >>> 13)) & (BUCKETS - 1);
}

export function titleBuckets(title: string): number[] {
  const named = cjkTitle(title) ?? title;
  const english = englishTitle(named);
  const words = (english === title ? title : `${title} | ${english}`)
    .normalize("NFKC")
    .toLowerCase()
    .replace(GENDERS, " ")
    .split(/[^\p{L}\p{M}+#&]+/u)
    .filter(Boolean)
    .slice(0, 40);
  const out = new Set<number>();
  const pieces = (text: string, from: number, to: number, seed: number) => {
    for (let n = from; n <= to; n++)
      for (let i = 0; i + n <= text.length; i++) out.add(bucket(text.slice(i, i + n), seed));
  };
  let before = "^";
  for (const word of words) {
    if (UNSPACED.test(word)) pieces(word, 1, 4, 3);
    else {
      out.add(bucket(word, 1));
      out.add(bucket(`${before} ${word}`, 2));
      if (word.length > 3) pieces(`<${word}>`, 4, 5, 4);
    }
    before = word;
  }
  return [...out];
}

// Its file: one weight a kind for a title of no words, each kind's share of all jobs (Float32), then the buckets.
export type KindModel = { base: Float32Array; share: Float32Array; weights: Int8Array };
export function kindModelFrom(file: Uint8Array): KindModel {
  const bytes = Uint8Array.from(brotliDecompressSync(file)).buffer;
  const floats = MODEL_KINDS * 4;
  return {
    base: new Float32Array(bytes, 0, MODEL_KINDS),
    share: new Float32Array(bytes, floats, MODEL_KINDS),
    weights: new Int8Array(bytes, 2 * floats),
  };
}

// How surely a guess must stand (0 to 1), how loudly the employer's other jobs speak, and how many average jobs its
// own are mixed with, so that one job says little. Measured on titles the rules know (docs/matching.md).
const SURE = 0.55;
const EMPLOYER_WEIGHT = 0.5;
const AVERAGE_JOBS = 3;

// The kind's code (kinds.ts), or 0 when nothing stands out. jobs: the employer's other jobs by kind code.
export function guessKind(
  { base, share, weights }: KindModel,
  title: string,
  jobs: ArrayLike<number>,
): number {
  const buckets = titleBuckets(title);
  const scale = 1 / (WEIGHT_STEPS * Math.sqrt(buckets.length || 1));
  let all = AVERAGE_JOBS;
  for (let kind = 0; kind < MODEL_KINDS; kind++) all += jobs[kind + 1] ?? 0;
  let best = 0;
  const scores = Array.from(base, (start, kind) => {
    let sum = 0;
    for (const at of buckets) sum += weights[at * MODEL_KINDS + kind]!;
    const own = ((jobs[kind + 1] ?? 0) + AVERAGE_JOBS * share[kind]!) / all;
    return start + sum * scale + EMPLOYER_WEIGHT * Math.log(own / share[kind]!);
  });
  scores.forEach((score, kind) => {
    if (score > scores[best]!) best = kind;
  });
  const total = scores.reduce((sum, score) => sum + Math.exp(score - scores[best]!), 0);
  return 1 / total >= SURE ? best + 1 : 0;
}
