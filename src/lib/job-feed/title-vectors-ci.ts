import { readFileSync, writeFileSync } from "node:fs";
import { z } from "zod";
import type { Db } from "@/db/client";
import { rebuildMatchIndex } from "./match-index";
import {
  saveTitleVectors,
  titleVectorRowSchema,
  waitingLimit,
  waitingTitles,
} from "./title-vectors";

// The daily workflow's title vector and match index steps (scripts/title-vectors-ci.ts). They run on
// GitHub's runner straight against the database, with the same functions /api/cron/title-vectors
// calls, so the results match and Vercel's small daily CPU allowance isn't spent on them.

export type TitleVectorsStep =
  | { step: "waiting"; out: string; limit: number }
  | { step: "save"; file: string }
  | { step: "rebuild" };

export const TITLE_VECTORS_USAGE =
  "Say which step: waiting OUT.json [--limit N], save VECTORS.json or rebuild.";

// What scripts/title-vectors.py embed writes; it also writes "dims", which saving doesn't need.
const VectorsFile = z.object({ vectors: z.array(titleVectorRowSchema) });

// null when the words don't name a step, so the script can show how to call it.
export function parseTitleVectorsStep(args: readonly string[]): TitleVectorsStep | null {
  const [step, ...rest] = args;
  const at = rest.indexOf("--limit");
  const asked = at === -1 ? undefined : rest[at + 1];
  if (at !== -1 && asked === undefined) return null;
  const files = at === -1 ? rest : rest.filter((_, i) => i !== at && i !== at + 1);
  if (step === "waiting" && files.length === 1) {
    return { step, out: files[0]!, limit: waitingLimit(asked) };
  }
  if (at !== -1) return null;
  if (step === "save" && files.length === 1) return { step, file: files[0]! };
  if (step === "rebuild" && files.length === 0) return { step };
  return null;
}

// Throws on a file title-vectors.py didn't write, before anything is saved, as the route's 400 did.
export async function saveVectorsFile(db: Db, file: string): Promise<number> {
  const parsed = VectorsFile.safeParse(JSON.parse(readFileSync(file, "utf8")));
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const where = first?.path.length ? ` at ${first.path.join(".")}` : "";
    throw new Error(`${file} isn't what title-vectors.py writes${where}: ${first?.message}`);
  }
  return saveTitleVectors(db, parsed.data.vectors);
}

// Runs one step and returns the line the workflow log shows.
export async function runTitleVectorsStep(
  db: Db,
  step: TitleVectorsStep,
  now: number,
): Promise<string> {
  if (step.step === "waiting") {
    const keys = await waitingTitles(db, step.limit);
    // scripts/title-vectors.py embed reads {"keys": [...]}.
    writeFileSync(step.out, JSON.stringify({ keys }));
    return `${keys.length} titles waiting`;
  }
  if (step.step === "save") return `${await saveVectorsFile(db, step.file)} titles saved`;
  const indexed = await rebuildMatchIndex(db, now);
  return indexed === null
    ? "No jobs table yet: nothing to rebuild."
    : `Rebuilt the match index and counts: ${indexed} jobs in the index.`;
}
