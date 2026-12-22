import { readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import type { Db } from "@/db/client";
import { egressLine } from "../store/egress";
import { rebuildMatchIndex, type RebuildStats } from "./match-index";
import {
  pruneChosenTitles,
  saveTitleVectors,
  titleVectorRowSchema,
  WAITING_MAX,
  waitingLimit,
  waitingTitles,
} from "./title-vectors";

// The daily workflow's title vector and match index steps (scripts/matching/title-vectors-ci.ts). They run on
// GitHub's runner straight against the database, so Vercel's small daily CPU allowance isn't spent on them.

// app: the app's database (APP_DATABASE_URL) once the jobs live in the workflow's own (JOB_DB_DIR): share copies the
// job database's coded titles there (scripts/matching/title-vectors-ci.ts, which holds both), only the titles people chose
// then wait there, and prune drops what nobody chose for 14 days (docs/job-files.md).
export type TitleVectorsStep =
  | { step: "waiting"; out: string; limit: number; app?: boolean }
  | { step: "save"; file: string; app?: boolean }
  | { step: "prune"; app: true }
  | { step: "share"; app: true }
  | { step: "rebuild"; full?: boolean };

export const TITLE_VECTORS_USAGE =
  "Say which step: waiting OUT.json [--limit N] [--app], save VECTORS.json [--app], share --app, prune --app or rebuild [--full].";

// What scripts/matching/title-vectors.py embed writes; it also writes "dims", which saving doesn't need.
const VectorsFile = z.object({ vectors: z.array(titleVectorRowSchema) });

// null when the words don't name a step, so the script can show how to call it.
export function parseTitleVectorsStep(args: readonly string[]): TitleVectorsStep | null {
  const app = args.includes("--app");
  const [step, ...rest] = args.filter((arg) => arg !== "--app");
  if (app) {
    const parsed = parseTitleVectorsStep([step!, ...rest]);
    if (parsed?.step === "waiting" || parsed?.step === "save") return { ...parsed, app };
    if (rest.length > 0) return null;
    return step === "prune" || step === "share" ? { step, app } : null;
  }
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
  // --full reads every job again, as the monthly build does (match-index.ts FULL_REBUILD_DATE).
  if (step === "rebuild" && files.length === 1 && files[0] === "--full")
    return { step, full: true };
  return null;
}

// Throws on a file title-vectors.py didn't write, before anything is saved, as the route's 400 did.
export async function saveVectorsFile(
  db: Db,
  file: string,
  options: { markJobs?: boolean } = {},
): Promise<number> {
  const parsed = VectorsFile.safeParse(JSON.parse(readFileSync(file, "utf8")));
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const where = first?.path.length ? ` at ${first.path.join(".")}` : "";
    throw new Error(`${file} isn't what title-vectors.py writes${where}: ${first?.message}`);
  }
  return saveTitleVectors(db, parsed.data.vectors, options);
}

// Titles embedded while the jobs are read and saved (daily.yml "Jobs"). Only one process may open the job database, so
// the merge and title-vectors.py follow meet in a folder: each time this saves the blocks of titles done since, and
// lists those still waiting.
export async function tradeTitles(db: Db, dir: string): Promise<number> {
  const blocks = readdirSync(dir).filter((name) => /^block-\d+\.json$/.test(name));
  let saved = 0;
  for (const block of blocks.map((name) => path.join(dir, name))) {
    saved += await saveVectorsFile(db, block);
    rmSync(block);
  }
  const list = path.join(dir, "waiting.json");
  writeFileSync(`${list}.part`, JSON.stringify({ keys: await waitingTitles(db, WAITING_MAX) }));
  renameSync(`${list}.part`, list);
  return saved;
}

// Runs one step and returns the line the workflow log shows.
export async function runTitleVectorsStep(
  db: Db,
  step: TitleVectorsStep,
  now: number,
): Promise<string> {
  if (step.step === "waiting") {
    const keys = await waitingTitles(db, step.limit);
    // scripts/matching/title-vectors.py embed reads {"keys": [...]}.
    writeFileSync(step.out, JSON.stringify({ keys }));
    return `${keys.length} titles waiting`;
  }
  if (step.step === "save")
    return `${await saveVectorsFile(db, step.file, { markJobs: !step.app })} titles saved`;
  if (step.step === "prune")
    return `${await pruneChosenTitles(db, now)} titles nobody chose for 14 days pruned`;
  if (step.step === "share")
    throw new Error("share reads the job database and writes the app's: run it from the script");
  let stats: RebuildStats | null = null;
  const indexed = await rebuildMatchIndex(db, now, {
    full: step.full === true,
    onDone: (done) => (stats = done),
  });
  if (indexed === null) return "No jobs table yet: nothing to rebuild.";
  const done = stats as RebuildStats | null;
  const how = done
    ? `${done.full ? "every job read (full build)" : "only changed openings read"}, ${done.read} rows read, ` +
      `${done.written} jobs rewritten; ${egressLine()}`
    : "";
  return `Rebuilt the match index and counts: ${indexed} jobs in the index${how ? `; ${how}` : ""}.`;
}
