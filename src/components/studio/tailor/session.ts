import { TEXT_LIMITS } from "@/config/plans";
import type { TailorResult } from "@/lib/ai/types";
import { sameJobUrl } from "@/lib/applications/thread";
import type { JobPosting, JobSource } from "@/lib/api/types";
import { readJsonItem, removeItem, writeItem, writeJsonItem } from "@/lib/browser-storage";
import type { Resume } from "@/lib/resume/schema";
import type { ScreeningQuestion } from "@/lib/ats/types";
import type { RequirementChoice, TailorChoices } from "./apply";
import { QUEUE_KEY } from "./queued-job";

export type ReadJob = Omit<JobPosting, "text">;

export type TailorDraft = {
  title: string;
  company: string;
  text: string;
  link?: string;
  posting?: ReadJob | null;
  paste?: boolean;
};

export type SavedWriting = { text: string; warnings: string[]; demo: boolean; savedId?: string };
export type SavedAnswer = SavedWriting & { id: string; question: string };

export type SavedResult = {
  id: string;
  sourceId: string;
  sourceUpdatedAt?: number;
  job: TailorDraft;
  result: TailorResult;
  demo?: boolean;
  choices?: TailorChoices;
  letter?: SavedWriting;
  answers?: SavedAnswer[];
  copyId?: string;
};

export const MAX_SAVED_ANSWERS = 5;

type Saved = { version: 1; draft: TailorDraft; last: SavedResult | null };

const STORAGE_KEY = "otto-tailor-v1";
const DRAFT_SAVE_MS = 400;

let queued: Saved | null = null;
let queuedTimer: ReturnType<typeof setTimeout> | null = null;
let flushesOnHide = false;
const resultJson = new WeakMap<SavedResult, string>();

export const EMPTY_DRAFT: TailorDraft = { title: "", company: "", text: "" };

export function sameRun(last: SavedResult, source: Resume, job: TailorDraft): boolean {
  const same = (a: string, b: string) => a.trim() === b.trim();
  return (
    last.sourceId === source.id &&
    last.sourceUpdatedAt === source.updatedAt &&
    same(last.job.text, job.text) &&
    same(last.job.title, job.title) &&
    same(last.job.company, job.company)
  );
}

const isString = (value: unknown): value is string => typeof value === "string";
const isTime = (value: unknown): value is number | null =>
  value === null || (typeof value === "number" && Number.isFinite(value));
const SOURCES = new Set<string>([
  "greenhouse",
  "lever",
  "ashby",
  "workable",
  "recruitee",
  "personio",
  "jsonld",
  "page",
] satisfies JobSource[]);
const isSource = (value: unknown): value is JobSource => isString(value) && SOURCES.has(value);

function readJob(value: unknown): ReadJob | null {
  const job = value as Partial<ReadJob> | null;
  if (
    !job ||
    !isString(job.url) ||
    !isSource(job.source) ||
    !isString(job.title) ||
    !isString(job.company) ||
    !isString(job.location) ||
    !isTime(job.firstPostedAt) ||
    !isTime(job.updatedAt ?? null) ||
    !isTime(job.closesAt ?? null)
  ) {
    return null;
  }
  const questions = toQuestions(job.questions);
  return {
    url: job.url,
    source: job.source,
    title: job.title,
    company: job.company,
    location: job.location,
    firstPostedAt: job.firstPostedAt,
    updatedAt: job.updatedAt ?? null,
    closesAt: job.closesAt ?? null,
    ...(questions.length > 0 ? { questions } : {}),
  };
}

const QUESTION_KINDS = new Set<string>([
  "yes_no",
  "single",
  "multi",
] satisfies ScreeningQuestion["kind"][]);

function toQuestions(value: unknown): ScreeningQuestion[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item: unknown): item is ScreeningQuestion =>
      isRecord(item) &&
      isString(item.label) &&
      typeof item.required === "boolean" &&
      isString(item.kind) &&
      QUESTION_KINDS.has(item.kind) &&
      Array.isArray(item.options) &&
      item.options.every(isString) &&
      typeof item.optionCount === "number",
  );
}

function toDraft(value: unknown): TailorDraft | null {
  const draft = value as Partial<TailorDraft> | null;
  if (!draft || !isString(draft.title) || !isString(draft.company) || !isString(draft.text))
    return null;
  const clean: TailorDraft = { title: draft.title, company: draft.company, text: draft.text };
  if (isString(draft.link)) clean.link = draft.link;
  const posting = readJob(draft.posting);
  if (posting) clean.posting = posting;
  if (typeof draft.paste === "boolean") clean.paste = draft.paste;
  return clean;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function isChoice(value: unknown): value is RequirementChoice {
  if (!isRecord(value)) return false;
  if (value.kind === "no") return true;
  const line = value.line;
  return (
    value.kind === "line" &&
    isRecord(line) &&
    isString(line.id) &&
    isString(line.parentId) &&
    isString(line.text)
  );
}

function toChoices(value: unknown): TailorChoices | undefined {
  if (!isRecord(value) || !isRecord(value.requirements) || !isRecord(value.reorder)) {
    return undefined;
  }
  if (typeof value.useSummary !== "boolean") return undefined;
  const requirements = Object.fromEntries(
    Object.entries(value.requirements).filter((entry): entry is [string, RequirementChoice] =>
      isChoice(entry[1]),
    ),
  );
  const reorder = Object.fromEntries(
    Object.entries(value.reorder).filter(
      (entry): entry is [string, boolean] => typeof entry[1] === "boolean",
    ),
  );
  return { requirements, reorder, useSummary: value.useSummary };
}

function toWriting(value: unknown): SavedWriting | undefined {
  if (!isRecord(value) || !isString(value.text) || !Array.isArray(value.warnings)) return undefined;
  return {
    text: value.text,
    warnings: value.warnings.filter(isString),
    demo: value.demo === true,
    ...(isString(value.savedId) ? { savedId: value.savedId } : {}),
  };
}

function toAnswers(value: unknown): SavedAnswer[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value
    .flatMap((item: unknown) => {
      const writing = toWriting(item);
      if (!writing || !isRecord(item) || !isString(item.id) || !isString(item.question)) return [];
      return [{ ...writing, id: item.id, question: item.question }];
    })
    .slice(0, MAX_SAVED_ANSWERS);
}

function isResult(value: unknown): value is TailorResult {
  const result = value as Partial<TailorResult> | null;
  return (
    Boolean(result?.job) &&
    Array.isArray(result?.keywords) &&
    Array.isArray(result?.askUser) &&
    Array.isArray(result?.bulletOrder) &&
    Array.isArray(result?.notes) &&
    isString(result?.summary)
  );
}

function toSavedResult(last: SavedResult): SavedResult {
  const requirements = Array.isArray(last.result.requirements) ? last.result.requirements : [];
  const clean: SavedResult = {
    id: last.id,
    sourceId: last.sourceId,
    job: last.job,
    result: { ...last.result, requirements },
  };
  if (last.demo === true) clean.demo = true;
  if (typeof last.sourceUpdatedAt === "number") clean.sourceUpdatedAt = last.sourceUpdatedAt;
  const choices = toChoices(last.choices);
  if (choices) clean.choices = choices;
  const letter = toWriting(last.letter);
  if (letter) clean.letter = letter;
  const answers = toAnswers(last.answers);
  if (answers?.length) clean.answers = answers;
  if (isString(last.copyId)) clean.copyId = last.copyId;
  return clean;
}

function read(): Saved | null {
  if (queued) return queued;
  const saved = readJsonItem(STORAGE_KEY, "session") as Partial<Saved> | null;
  const draft = saved?.version === 1 ? toDraft(saved.draft) : null;
  if (!saved || !draft) return null;
  const last = saved.last ?? null;
  const valid =
    last !== null &&
    isString(last.id) &&
    isString(last.sourceId) &&
    toDraft(last.job) !== null &&
    isResult(last.result);
  return { version: 1, draft, last: valid ? toSavedResult(last) : null };
}

export type QueuedJob = {
  link: string;
  title: string;
  company: string;
  location: string;
  text: string;
  postedAt: number | null;
  readLink: boolean;
  jobId?: string;
  posting?: ReadJob;
  // false: show the post read from the link and wait for the Compare press.
  compare?: boolean;
};

const JOB_REF_KEY = "otto-tailor-job-ref-v1";

let queuedVersion = 0;
const queueListeners = new Set<() => void>();

// Lets an open Tailor step pick up a job queued while it shows, such as from a /studio?job= link.
export function subscribeQueuedJob(listener: () => void): () => void {
  queueListeners.add(listener);
  return () => queueListeners.delete(listener);
}

export function queuedJobVersion(): number {
  return queuedVersion;
}

// Ties the tailored copy to its Jobs entry, so the tracker can link the two.
export function rememberJobRef(job: Pick<QueuedJob, "jobId" | "link">): void {
  if (job.jobId) writeJsonItem(JOB_REF_KEY, { id: job.jobId, link: job.link }, "session");
  else removeItem(JOB_REF_KEY, "session");
}

export function queueJobForTailor(job: QueuedJob): void {
  const queued = { ...job, text: job.text.slice(0, TEXT_LIMITS.jobPostChars) };
  if (!writeJsonItem(QUEUE_KEY, queued, "session")) return;
  rememberJobRef(job);
  queuedVersion += 1;
  for (const listener of queueListeners) listener();
}

export function queuedJobIdFor(link: string | undefined): string | null {
  const ref = readJsonItem(JOB_REF_KEY, "session") as { id?: unknown; link?: unknown } | null;
  if (!link || typeof ref?.id !== "string" || typeof ref.link !== "string") return null;
  return sameJobUrl(ref.link, link) ? ref.id : null;
}

export function peekQueuedJob(): QueuedJob | null {
  const job = readJsonItem(QUEUE_KEY, "session") as Partial<QueuedJob> | null;
  if (
    !job ||
    !isString(job.link) ||
    !isString(job.title) ||
    !isString(job.company) ||
    !isString(job.location) ||
    !isString(job.text) ||
    typeof job.readLink !== "boolean"
  ) {
    return null;
  }
  const posting = readJob(job.posting);
  return {
    link: job.link,
    title: job.title,
    company: job.company,
    location: job.location,
    text: job.text,
    postedAt: typeof job.postedAt === "number" ? job.postedAt : null,
    readLink: job.readLink,
    ...(posting ? { posting } : {}),
    ...(job.compare === false ? { compare: false } : {}),
  };
}

export function clearQueuedJob(): void {
  removeItem(QUEUE_KEY, "session");
}

export function loadDraft(): TailorDraft {
  return read()?.draft ?? EMPTY_DRAFT;
}

export function loadResult(sourceId: string): SavedResult | null {
  const last = read()?.last ?? null;
  return last?.sourceId === sourceId ? last : null;
}

function savedOf(draft: TailorDraft, last: SavedResult | null): Saved {
  return {
    version: 1,
    draft: { ...draft, text: draft.text.slice(0, TEXT_LIMITS.jobPostChars * 2) },
    last,
  };
}

// A result runs to tens of KB and rarely changes while the post is typed, so its JSON is kept.
function write({ draft, last }: Saved): void {
  try {
    let json = "null";
    if (last) {
      json = resultJson.get(last) ?? JSON.stringify(last);
      resultJson.set(last, json);
    }
    const draftJson = JSON.stringify(draft);
    writeItem(STORAGE_KEY, `{"version":1,"draft":${draftJson},"last":${json}}`, "session");
  } catch {}
}

function dropQueued(): void {
  if (queuedTimer !== null) clearTimeout(queuedTimer);
  queuedTimer = null;
  queued = null;
}

export function saveTailorSession(draft: TailorDraft, last: SavedResult | null): void {
  dropQueued();
  write(savedOf(draft, last));
}

// Typing in the post writes at most every DRAFT_SAVE_MS; loadDraft and loadResult see it at once.
export function queueTailorSession(draft: TailorDraft, last: SavedResult | null): void {
  queued = savedOf(draft, last);
  queuedTimer ??= setTimeout(flushTailorSession, DRAFT_SAVE_MS);
  if (!flushesOnHide && typeof window !== "undefined") {
    flushesOnHide = true;
    window.addEventListener("pagehide", flushTailorSession);
  }
}

export function flushTailorSession(): void {
  const next = queued;
  dropQueued();
  if (next) write(next);
}

// Saved the moment it lands, even after the step was left, beside the newest draft.
export function saveTailorResult(last: SavedResult): void {
  saveTailorSession(loadDraft(), last);
}

// A post handed over from another page wins over a job still queued from Jobs.
export function setTailorDraft(draft: TailorDraft): void {
  clearQueuedJob();
  saveTailorSession(draft, read()?.last ?? null);
}
