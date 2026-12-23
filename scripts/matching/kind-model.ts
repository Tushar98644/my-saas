import { readFileSync, writeFileSync } from "node:fs";
import { brotliCompressSync } from "node:zlib";
import { kindOf } from "@/features/board/lib/kind-of";
import {
  BUCKETS,
  MODEL_KINDS,
  titleBuckets,
  WEIGHT_STEPS,
} from "@/features/jobs/lib/job-titles/kind-model";
import { readTitle } from "@/features/jobs/lib/job-titles";
import { familyCode, packOccupation } from "@/features/jobs/lib/store/codes";

// Teaches the title model (src/features/jobs/lib/job-titles/kind-model.ts) from titles the rules read:
//   bun scripts/matching/kind-model.ts titles.tsv     (a line a title: title, tab, its number of jobs)
// Plain logistic regression over the title's buckets, two minutes for a million titles. Again after the kinds or many
// title rules change; the titles are those of Stapply's public files (docs/matching.md, "Kinds of work").

const OUT = "src/data/job-titles/kind-model.br";
const EPOCHS = 3;
const RATE = 0.5;
const KEPT_OUT = 0.03;

let seed = 7;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

type Title = { buckets: Uint32Array; kind: number; weight: number };
const titles: Title[] = [];
const share = new Float32Array(MODEL_KINDS);
for (const line of readFileSync(process.argv[2]!, "utf8").split("\n")) {
  const [title, n] = line.split("\t");
  if (!title) continue;
  const read = readTitle(title);
  const code = kindOf(packOccupation(read.occupation), familyCode(read.family));
  if (code === 0) continue;
  const jobs = Number(n) || 1;
  share[code - 1]! += jobs;
  titles.push({
    buckets: Uint32Array.from(titleBuckets(title)),
    kind: code - 1,
    weight: Math.min(3, 1 + Math.log2(jobs) / 2),
  });
}
const jobs = share.reduce((sum, n) => sum + n, 0);
share.forEach((n, kind) => (share[kind] = n / jobs));
for (let i = titles.length - 1; i > 0; i--) {
  const j = Math.floor(random() * (i + 1));
  [titles[i], titles[j]] = [titles[j]!, titles[i]!];
}
const test = titles.splice(0, Math.floor(titles.length * KEPT_OUT));

const weights = new Float32Array(BUCKETS * MODEL_KINDS);
const base = new Float32Array(MODEL_KINDS);
const odds = new Float32Array(MODEL_KINDS);
function score(buckets: Uint32Array): number {
  odds.set(base);
  const scale = 1 / Math.sqrt(buckets.length || 1);
  for (const at of buckets)
    for (let k = 0; k < MODEL_KINDS; k++) odds[k]! += weights[at * MODEL_KINDS + k]! * scale;
  const top = Math.max(...odds);
  let sum = 0;
  for (let k = 0; k < MODEL_KINDS; k++) sum += odds[k] = Math.exp(odds[k]! - top);
  for (let k = 0; k < MODEL_KINDS; k++) odds[k]! /= sum;
  return scale;
}

let done = 0;
for (let epoch = 1; epoch <= EPOCHS; epoch++) {
  for (const { buckets, kind, weight } of titles) {
    const rate = RATE * (1 - done++ / (titles.length * EPOCHS)) * weight;
    const scale = score(buckets);
    odds[kind]! -= 1;
    for (let k = 0; k < MODEL_KINDS; k++) {
      base[k]! -= odds[k]! * rate * 0.02;
      odds[k]! *= rate * scale;
    }
    for (const at of buckets)
      for (let k = 0; k < MODEL_KINDS; k++) weights[at * MODEL_KINDS + k]! -= odds[k]!;
  }
  let right = 0;
  for (const { buckets, kind } of test) {
    score(buckets);
    if (odds.indexOf(Math.max(...odds)) === kind) right++;
  }
  console.log(
    `round ${epoch}: ${((100 * right) / test.length).toFixed(1)}% of ${test.length} right`,
  );
}

const whole = Int8Array.from(weights, (weight) =>
  Math.max(-127, Math.min(127, Math.round(weight * WEIGHT_STEPS))),
);
const file = brotliCompressSync(
  Buffer.concat([base, share, whole].map((part) => Buffer.from(part.buffer))),
);
writeFileSync(OUT, file);
console.log(`${OUT}: ${Math.round(file.byteLength / 1024)} KB`);
