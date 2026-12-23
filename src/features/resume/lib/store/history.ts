import { SAVED_VERSIONS, type PlanId } from "@/config/plans";
import { fmt } from "@/i18n/format";
import type { RecruiterReport } from "@/features/resume/lib/checks/types";
import { cleanTitle, isTitleTaken, resumeTitle } from "@/features/resume/lib/ops";
import { newId, type Resume } from "@/features/resume/lib/schema";

const HISTORY_LIMIT = 100;
const MERGE_WINDOW_MS = 800;

export const EDIT_LABELS = {
  fix: "Otto fixed a line",
  summary: "Otto wrote your summary",
  tailor: "Otto tailored this copy",
  format: "Changed the format",
} as const;

// Labels the store writes itself; the history controls show each in the studio's language.
export const RENAMED_LABEL = "Renamed the resume";
export const restoredLabel = (name: string) => `Restored “${name}”`;

export type EditOptions = {
  label?: string;
};

type HistoryStep = {
  resume: Resume;
  label?: string;
};

export type ResumeHistory = {
  past: readonly HistoryStep[];
  future: readonly HistoryStep[];
  burstAt: number | null;
};

export const EMPTY_HISTORY: ResumeHistory = { past: [], future: [], burstAt: null };

function step(resume: Resume, label: string | undefined): HistoryStep {
  return label ? { resume, label } : { resume };
}

export function recordEdit(
  history: ResumeHistory,
  before: Resume,
  options: EditOptions | undefined,
  now: number,
): ResumeHistory {
  const label = options?.label?.trim() || undefined;
  if (!label && history.burstAt !== null && now - history.burstAt < MERGE_WINDOW_MS) {
    return { past: history.past, future: [], burstAt: now };
  }
  const past = [...history.past, step(before, label)];
  return {
    past: past.length > HISTORY_LIMIT ? past.slice(past.length - HISTORY_LIMIT) : past,
    future: [],
    burstAt: label ? null : now,
  };
}

export type HistoryMove = { history: ResumeHistory; resume: Resume; label?: string };

export function undoMove(history: ResumeHistory, current: Resume): HistoryMove | null {
  const last = history.past.at(-1);
  if (!last) return null;
  return {
    resume: last.resume,
    label: last.label,
    history: {
      past: history.past.slice(0, -1),
      future: [...history.future, step(current, last.label)],
      burstAt: null,
    },
  };
}

export function redoMove(history: ResumeHistory, current: Resume): HistoryMove | null {
  const next = history.future.at(-1);
  if (!next) return null;
  return {
    resume: next.resume,
    label: next.label,
    history: {
      past: [...history.past, step(current, next.label)],
      future: history.future.slice(0, -1),
      burstAt: null,
    },
  };
}

export function adoptState(
  state: Resume,
  current: Resume,
  others: Iterable<Resume>,
  now: number,
): Resume {
  const title = isTitleTaken(resumeTitle(state), others, current.id) ? current.title : state.title;
  return { ...state, id: current.id, createdAt: current.createdAt, title, updatedAt: now };
}

// The most of one resume a browser holds: Pro's number, and room for the ones kept for the person beside them.
export const VERSION_LIMIT = SAVED_VERSIONS.pro + 5;
export const VERSION_NAME_MAX = 60;

export type ResumeVersion = {
  id: string;
  name: string;
  savedAt: number;
  resume: Resume;
  auto?: boolean;
};

export function cleanVersionName(name: string): string {
  return cleanTitle(name).slice(0, VERSION_NAME_MAX).trim();
}

export function newVersion(resume: Resume, name: string, now: number, auto = false): ResumeVersion {
  const version: ResumeVersion = { id: newId(), name, savedAt: now, resume };
  return auto ? { ...version, auto } : version;
}

let planLimit = SAVED_VERSIONS.pro;

// Null while the plan isn't known: Pro's number, so nothing goes that the plan would have kept.
export function setVersionPlan(plan: PlanId | null): void {
  planLimit = SAVED_VERSIONS[plan ?? "pro"];
}

// Someone holding more than their plan's number keeps them all: past it, one goes for each one added.
export function addVersion(
  versions: readonly ResumeVersion[],
  version: ResumeVersion,
): ResumeVersion[] {
  const dropped = version.auto ? spareToDrop(versions) : versionToDrop(versions);
  return capVersions([version, ...versions.filter((v) => v !== dropped)]);
}

// One the person named goes last, and never the newest.
export function capVersions(versions: ResumeVersion[]): ResumeVersion[] {
  while (versions.length > VERSION_LIMIT) {
    const oldest = [isSpare, (v: ResumeVersion) => v.auto === true]
      .map((kind) => versions.findLastIndex(kind))
      .find((index) => index > 0);
    versions.splice(oldest ?? versions.length - 1, 1);
  }
  return versions;
}

// The copy that lost when a resume changed on two devices before they synced.
export const CONFLICT_VERSION_NAMES = {
  here: "Edits on this device",
  elsewhere: "Edits from another device",
} as const;

// Kept for the person, not by them, so the first to make room. The copy that lost a conflict isn't: those edits are
// nowhere else.
function isSpare({ auto, name }: ResumeVersion): boolean {
  return auto === true && !Object.values<string>(CONFLICT_VERSION_NAMES).includes(name);
}

function spareToDrop(versions: readonly ResumeVersion[]): ResumeVersion | null {
  return versions.length < planLimit ? null : (versions.findLast(isSpare) ?? null);
}

// What saving one more by name takes away, which the form says first: the oldest named one once the plan's number of
// those is reached. One kept for the person never pushes out one they named.
export function versionToDrop(versions: readonly ResumeVersion[]): ResumeVersion | null {
  const named = versions.filter((v) => !v.auto);
  return named.length < planLimit ? spareToDrop(versions) : (named.at(-1) ?? null);
}

export function sameContent(a: Resume, b: Resume): boolean {
  const content = (r: Resume) => JSON.stringify({ ...r, updatedAt: 0 });
  return a === b || content(a) === content(b);
}

export function isSaved(resume: Resume, versions: readonly ResumeVersion[]): boolean {
  return versions.some((v) => sameContent(v.resume, resume));
}

export function suggestVersionName(
  versions: readonly ResumeVersion[],
  template = "Version {number}",
): string {
  return fmt(template, { number: versions.filter((v) => !v.auto).length + 1 });
}

// The account refuses a deleted id, so restoring makes a copy under a new id.

export const TRASH_DAYS = 30;
export const TRASH_KEEP_MS = TRASH_DAYS * 24 * 60 * 60 * 1000;
const TRASH_LIMIT = 30;

export type TrashedResume = {
  resume: Resume;
  deletedAt: number;
  report?: RecruiterReport;
  versions?: ResumeVersion[];
};

export function freshTrash(trash: readonly TrashedResume[], now: number): TrashedResume[] {
  return trash
    .filter((entry) => now - entry.deletedAt < TRASH_KEEP_MS)
    .sort((a, b) => b.deletedAt - a.deletedAt)
    .slice(0, TRASH_LIMIT);
}

export function daysLeft(entry: TrashedResume, now: number): number {
  const left = entry.deletedAt + TRASH_KEEP_MS - now;
  return Math.max(0, Math.ceil(left / (24 * 60 * 60 * 1000)));
}
