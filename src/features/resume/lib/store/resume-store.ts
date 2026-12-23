"use client";

import { useEffect, useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import { browserStorage } from "@/lib/browser-storage";
import type { RecruiterReport } from "@/features/resume/lib/checks/types";
import {
  cleanTitle,
  cloneResume,
  copyTitle,
  isTitleTaken,
  resumeTitle,
  touch,
  uniqueTitle,
} from "@/features/resume/lib/ops";
import type { Resume, TailorMeta } from "@/features/resume/lib/schema";
import {
  addVersion,
  adoptState,
  cleanVersionName,
  CONFLICT_VERSION_NAMES,
  RENAMED_LABEL,
  restoredLabel,
  EMPTY_HISTORY,
  freshTrash,
  isSaved,
  newVersion,
  recordEdit,
  redoMove,
  undoMove,
  type EditOptions,
  type HistoryMove,
  type ResumeHistory,
  type ResumeVersion,
  type TrashedResume,
} from "./history";
import {
  migrateStudio,
  sanitizeArchive,
  STUDIO_STORAGE_KEY,
  STUDIO_STORE_VERSION,
  type PersistedStudio,
  type Removals,
  type SavedStudio,
} from "./persisted";
import { createStudioStorage, type LocalSave } from "./studio-storage";
import { mergeSaves, sameStudio } from "./tab-merge";

export const STUDIO_STEPS = ["upload", "review", "fix", "tailor", "download"] as const;
export type StudioStep = (typeof STUDIO_STEPS)[number];

export type TailorCopyMeta = Omit<TailorMeta, "baseResumeId" | "createdAt">;

export type { EditOptions, ResumeVersion, TrashedResume };
export { EDIT_LABELS } from "./history";

type StudioState = {
  resumes: Record<string, Resume>;
  order: string[];
  activeId: string | null;
  reports: Record<string, RecruiterReport>;
  exportReports: Record<string, RecruiterReport>;
  step: StudioStep;
  versions: Record<string, ResumeVersion[]>;
  trash: TrashedResume[];
  history: Record<string, ResumeHistory>;

  addResume: (resume: Resume, report?: RecruiterReport) => void;
  updateResume: (id: string, updater: (resume: Resume) => Resume, options?: EditOptions) => void;
  removeResume: (id: string) => void;
  // Drops copies the account keeps, at the versions given, without a word to other tabs or devices that they were
  // deleted. One in use here (open, with saved versions or undo steps) or changed meanwhile stays.
  letGo: (copies: readonly Resume[]) => void;
  renameResume: (id: string, title: string) => boolean;
  duplicateResume: (id: string) => string | null;
  setActive: (id: string) => void;
  setStep: (step: StudioStep) => void;
  setExportReport: (id: string, report: RecruiterReport) => void;
  createTailoredCopy: (
    baseId: string,
    meta: TailorCopyMeta,
    apply: (copy: Resume) => Resume,
  ) => string | null;
  mergeFromCloud: (
    cloud: Resume[],
    deletedIds?: readonly string[],
    conflicted?: ReadonlySet<string>,
  ) => Resume[];
  clearAll: () => void;

  undo: (id: string) => boolean;
  redo: (id: string) => boolean;

  saveVersion: (id: string, name: string) => ResumeVersion | null;
  restoreVersion: (id: string, versionId: string) => boolean;
  deleteVersion: (id: string, versionId: string) => void;
  putVersionBack: (id: string, version: ResumeVersion) => boolean;

  trashResume: (id: string) => boolean;
  restoreFromTrash: (trashedId: string) => string | null;
  deleteFromTrash: (trashedId: string) => void;
  emptyTrash: () => void;
};

const SAVE_DELAY_MS = 400;
const SAVE_MAX_WAIT_MS = 2_000;
const NO_CONFLICTS: ReadonlySet<string> = new Set();

const initialData = {
  resumes: {} as Record<string, Resume>,
  order: [] as string[],
  activeId: null as string | null,
  reports: {} as Record<string, RecruiterReport>,
  exportReports: {} as Record<string, RecruiterReport>,
  step: "upload" as StudioStep,
  versions: {} as Record<string, ResumeVersion[]>,
  trash: [] as TrashedResume[],
  history: {} as Record<string, ResumeHistory>,
};

type StudioData = typeof initialData;

function persistedOf(s: StudioData): PersistedStudio {
  return {
    resumes: s.resumes,
    order: s.order,
    activeId: s.activeId,
    reports: s.reports,
    exportReports: s.exportReports,
    step: s.step,
    versions: s.versions,
    trash: s.trash,
  };
}

// Never older than the copy it changes, so an edit on a device with a slow clock is still newer.
function editedAt(resume: Resume, now = Date.now()): number {
  return Math.max(now, resume.updatedAt + 1);
}

function omitKeys<T>(record: Record<string, T>, ids: ReadonlySet<string>): Record<string, T> {
  if (![...ids].some((id) => Object.hasOwn(record, id))) return record;
  const next = { ...record };
  for (const id of ids) delete next[id];
  return next;
}

function withoutResumes(s: StudioData, ids: ReadonlySet<string>): StudioData {
  const order = s.order.filter((id) => !ids.has(id));
  const activeId = s.activeId !== null && ids.has(s.activeId) ? (order[0] ?? null) : s.activeId;
  return {
    resumes: omitKeys(s.resumes, ids),
    reports: omitKeys(s.reports, ids),
    exportReports: omitKeys(s.exportReports, ids),
    versions: omitKeys(s.versions, ids),
    history: omitKeys(s.history, ids),
    trash: s.trash,
    order,
    activeId,
    step: activeId ? s.step : "upload",
  };
}

const studioStorage = createStudioStorage({
  area: () => browserStorage(),
  version: STUDIO_STORE_VERSION,
  delayMs: SAVE_DELAY_MS,
  maxWaitMs: SAVE_MAX_WAIT_MS,
  migrate: migrateStudio,
  absorb: (theirs, base, removed) => absorbOtherTab(theirs, base, removed),
  warn: (message) => console.warn(`[studio] ${message}`),
});

export const useStudioStore = create<StudioState>()(
  persist(
    (set, get) => {
      function applyMove(id: string, move: (h: ResumeHistory, r: Resume) => HistoryMove | null) {
        const s = get();
        const current = s.resumes[id];
        if (!current) return false;
        const moved = move(s.history[id] ?? EMPTY_HISTORY, current);
        if (!moved) return false;
        const others = Object.values(s.resumes);
        set({
          resumes: {
            ...s.resumes,
            [id]: adoptState(moved.resume, current, others, editedAt(current)),
          },
          history: { ...s.history, [id]: moved.history },
        });
        return true;
      }

      return {
        ...initialData,

        addResume: (resume, report) =>
          set((s) => {
            const current = resumeTitle(resume);
            const title = uniqueTitle(current, Object.values(s.resumes), resume.id);
            const named = title === current ? resume : { ...resume, title };
            return {
              resumes: { ...s.resumes, [named.id]: named },
              order: [named.id, ...s.order.filter((id) => id !== named.id)],
              activeId: named.id,
              reports: report ? { ...s.reports, [named.id]: report } : s.reports,
            };
          }),

        // An updater that changes nothing leaves the resume, its date and storage alone.
        updateResume: (id, updater, options) => {
          const s = get();
          const current = s.resumes[id];
          if (!current) return;
          const next = updater(current);
          if (next === current) return;
          const now = Date.now();
          set({
            resumes: { ...s.resumes, [id]: touch(next, editedAt(current, now)) },
            history: {
              ...s.history,
              [id]: recordEdit(s.history[id] ?? EMPTY_HISTORY, current, options, now),
            },
          });
        },

        removeResume: (id) => set((s) => withoutResumes(s, new Set([id]))),

        // In one go, from reading another tab's last save to writing this one: an edit saved there in between would
        // go with the copy.
        letGo: (copies) => {
          studioStorage.sync();
          const s = get();
          const ids = copies
            .filter(
              ({ id, updatedAt }) =>
                s.resumes[id]?.updatedAt === updatedAt &&
                s.activeId !== id &&
                !s.versions[id]?.length &&
                !s.history[id],
            )
            .map(({ id }) => id);
          if (ids.length === 0) return;
          studioStorage.letGo(ids);
          set(withoutResumes(s, new Set(ids)));
          studioStorage.flush();
          if (studioStorage.saveState() !== "failed") return;
          // Other tabs never heard, so they stay here too.
          studioStorage.letGo([]);
          set(s);
        },

        renameResume: (id, title) => {
          const next = cleanTitle(title);
          const current = get().resumes[id];
          if (!next || !current) return false;
          if (isTitleTaken(next, Object.values(get().resumes), id)) return false;
          if (next !== current.title) {
            get().updateResume(id, (r) => ({ ...r, title: next }), { label: RENAMED_LABEL });
          }
          return true;
        },

        duplicateResume: (id) => {
          const base = get().resumes[id];
          if (!base) return null;
          const copy = cloneResume(base, {
            title: uniqueTitle(copyTitle(base), Object.values(get().resumes)),
          });
          set((s) => {
            const report = s.reports[id];
            return {
              resumes: { ...s.resumes, [copy.id]: copy },
              order: [copy.id, ...s.order],
              reports: report ? { ...s.reports, [copy.id]: report } : s.reports,
            };
          });
          return copy.id;
        },

        setActive: (id) => {
          const s = get();
          if (s.resumes[id] && s.activeId !== id) set({ activeId: id });
        },

        setStep: (step) => {
          if (get().step !== step) set({ step });
        },

        setExportReport: (id, report) =>
          set((s) => ({ exportReports: { ...s.exportReports, [id]: report } })),

        createTailoredCopy: (baseId, meta, apply) => {
          const base = get().resumes[baseId];
          if (!base) return null;
          const now = Date.now();
          const title = [meta.jobTitle || "Tailored", meta.company].filter(Boolean).join(" at ");
          const copy = apply(
            cloneResume(
              base,
              {
                source: "tailored",
                title,
                tailor: { ...meta, baseResumeId: baseId, createdAt: now },
              },
              now,
            ),
          );
          get().addResume(copy);
          return copy.id;
        },

        mergeFromCloud: (cloud, deletedIds = [], conflicted = NO_CONFLICTS) => {
          const deleted = new Set(deletedIds);
          const local = get().resumes;
          const live = cloud.filter((r) => !deleted.has(r.id));
          const cloudById = new Map(live.map((r) => [r.id, r]));
          const incoming = live.filter((r) => !local[r.id] || r.updatedAt > local[r.id]!.updatedAt);
          const gone = new Set(Object.keys(local).filter((id) => deleted.has(id)));
          const now = Date.now();
          // Changed on two devices before they synced: the copy that loses becomes a saved version.
          const losers = live.flatMap((r) => {
            const here = local[r.id];
            if (!here || !conflicted.has(r.id) || here.updatedAt === r.updatedAt) return [];
            return r.updatedAt > here.updatedAt
              ? [newVersion(here, CONFLICT_VERSION_NAMES.here, now, true)]
              : [newVersion(r, CONFLICT_VERSION_NAMES.elsewhere, now, true)];
          });
          if (incoming.length || gone.size || losers.length) {
            set((s) => {
              const kept: StudioData = gone.size ? withoutResumes(s, gone) : s;
              const activeId = kept.activeId ?? incoming[0]?.id ?? null;
              let versions = kept.versions;
              for (const version of losers) {
                const id = version.resume.id;
                versions = { ...versions, [id]: addVersion(versions[id] ?? [], version) };
              }
              return {
                resumes: {
                  ...kept.resumes,
                  ...Object.fromEntries(incoming.map((r) => [r.id, r])),
                },
                reports: kept.reports,
                exportReports: kept.exportReports,
                versions,
                // Undoing past a newer cloud copy would bring back what was changed there.
                history: omitKeys(kept.history, new Set(incoming.map((r) => r.id))),
                order: [
                  ...kept.order,
                  ...incoming.map((r) => r.id).filter((id) => !kept.order.includes(id)),
                ],
                activeId,
                step: activeId ? s.step : "upload",
              };
            });
          }
          return Object.values(local).filter((r) => {
            if (deleted.has(r.id)) return false;
            const remote = cloudById.get(r.id);
            return !remote || r.updatedAt > remote.updatedAt;
          });
        },

        // Saved at once: clearing is for a computer someone else may use next.
        clearAll: () => {
          set({ ...initialData });
          studioStorage.flush();
        },

        undo: (id) => applyMove(id, undoMove),

        redo: (id) => applyMove(id, redoMove),

        saveVersion: (id, name) => {
          const resume = get().resumes[id];
          const clean = cleanVersionName(name);
          if (!resume || !clean) return null;
          const version = newVersion(resume, clean, Date.now());
          set((s) => ({
            versions: { ...s.versions, [id]: addVersion(s.versions[id] ?? [], version) },
          }));
          return version;
        },

        restoreVersion: (id, versionId) => {
          const s = get();
          const current = s.resumes[id];
          const saved = s.versions[id] ?? [];
          const version = saved.find((v) => v.id === versionId);
          if (!current || !version) return false;
          const now = Date.now();
          const kept = isSaved(current, saved)
            ? saved
            : addVersion(
                saved,
                newVersion(current, `Before restoring “${version.name}”`, now, true),
              );
          const restored = adoptState(
            version.resume,
            current,
            Object.values(s.resumes),
            editedAt(current, now),
          );
          set({
            resumes: { ...s.resumes, [id]: restored },
            versions: { ...s.versions, [id]: kept },
            history: {
              ...s.history,
              [id]: recordEdit(
                s.history[id] ?? EMPTY_HISTORY,
                current,
                { label: restoredLabel(version.name) },
                now,
              ),
            },
          });
          return true;
        },

        deleteVersion: (id, versionId) =>
          set((s) => {
            const list = s.versions[id];
            if (!list?.some((v) => v.id === versionId)) return s;
            const rest = list.filter((v) => v.id !== versionId);
            return {
              versions: rest.length
                ? { ...s.versions, [id]: rest }
                : omitKeys(s.versions, new Set([id])),
            };
          }),

        putVersionBack: (id, version) => {
          const s = get();
          const list = s.versions[id] ?? [];
          if (!s.resumes[id] || list.some((v) => v.id === version.id)) return false;
          const next = [...list, version].sort((a, b) => b.savedAt - a.savedAt);
          set({ versions: { ...s.versions, [id]: next } });
          return true;
        },

        trashResume: (id) => {
          const s = get();
          const resume = s.resumes[id];
          if (!resume) return false;
          const now = Date.now();
          const report = s.reports[id];
          const versions = s.versions[id];
          const entry: TrashedResume = {
            resume,
            deletedAt: now,
            ...(report ? { report } : {}),
            ...(versions?.length ? { versions } : {}),
          };
          set({
            ...withoutResumes(s, new Set([id])),
            trash: freshTrash([entry, ...s.trash.filter((t) => t.resume.id !== id)], now),
          });
          return true;
        },

        restoreFromTrash: (trashedId) => {
          const s = get();
          const entry = s.trash.find((t) => t.resume.id === trashedId);
          if (!entry) return null;
          const copy = cloneResume(entry.resume, {
            title: uniqueTitle(resumeTitle(entry.resume), Object.values(s.resumes)),
          });
          const versions = entry.versions?.map((v) => ({
            ...v,
            resume: { ...v.resume, id: copy.id },
          }));
          set({
            resumes: { ...s.resumes, [copy.id]: copy },
            order: [copy.id, ...s.order],
            activeId: s.activeId ?? copy.id,
            reports: entry.report ? { ...s.reports, [copy.id]: entry.report } : s.reports,
            versions: versions?.length ? { ...s.versions, [copy.id]: versions } : s.versions,
            trash: s.trash.filter((t) => t !== entry),
          });
          return copy.id;
        },

        deleteFromTrash: (trashedId) =>
          set((s) => ({ trash: s.trash.filter((t) => t.resume.id !== trashedId) })),

        emptyTrash: () => set((s) => (s.trash.length ? { trash: [] } : s)),
      };
    },
    {
      name: STUDIO_STORAGE_KEY,
      version: STUDIO_STORE_VERSION,
      migrate: (persisted, fromVersion) => migrateStudio(persisted, fromVersion) as PersistedStudio,
      merge: (persisted, current) =>
        persisted && typeof persisted === "object"
          ? {
              ...current,
              ...(persisted as Partial<PersistedStudio>),
              ...sanitizeArchive(persisted, Date.now()),
            }
          : current,
      storage: studioStorage,
      // Rehydrated in useStudioHydrated() so server and first client render match.
      skipHydration: true,
      partialize: (s) => persistedOf(s),
    },
  ),
);

function absorbOtherTab(
  theirs: SavedStudio | null,
  base: SavedStudio | null,
  removed: Removals,
): PersistedStudio | null {
  const s = useStudioStore.getState();
  const mine = persistedOf(s);
  const { state, replaced, extra } = mergeSaves(mine, base, theirs, removed, Date.now());
  // Undoing past another tab's copy would bring back what was changed there.
  if (!sameStudio(state, mine)) {
    useStudioStore.setState({ ...state, history: omitKeys(s.history, replaced) });
  }
  return extra ? state : null;
}

// Saves now instead of after the pause, for sign-out on a shared computer.
export function flushStudio(): void {
  studioStorage.flush();
}

export function useLocalSave(): LocalSave {
  return useSyncExternalStore(studioStorage.subscribeSaves, studioStorage.saveState, () => "saved");
}

const subscribeHydration = (onChange: () => void) =>
  useStudioStore.persist.onFinishHydration(onChange);

export function useStudioHydrated(): boolean {
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    () => useStudioStore.persist.hasHydrated(),
    () => false,
  );
  useEffect(() => {
    if (!useStudioStore.persist.hasHydrated()) void useStudioStore.persist.rehydrate();
  }, []);
  return hydrated;
}

export function useActiveResume(): Resume | null {
  return useStudioStore((s) => (s.activeId ? (s.resumes[s.activeId] ?? null) : null));
}

export function useActiveReport(): RecruiterReport | null {
  return useStudioStore((s) => (s.activeId ? (s.reports[s.activeId] ?? null) : null));
}

export function useResumeList(): Resume[] {
  return useStudioStore(
    useShallow((s) => s.order.map((id) => s.resumes[id]).filter((r): r is Resume => Boolean(r))),
  );
}

export type HistoryStatus = {
  canUndo: boolean;
  canRedo: boolean;
  undoLabel: string | undefined;
  redoLabel: string | undefined;
};

export function useHistoryStatus(id: string | null): HistoryStatus {
  return useStudioStore(
    useShallow((s) => {
      const history = id ? s.history[id] : undefined;
      const undo = history?.past.at(-1);
      const redo = history?.future.at(-1);
      return {
        canUndo: Boolean(undo),
        canRedo: Boolean(redo),
        undoLabel: undo?.label,
        redoLabel: redo?.label,
      };
    }),
  );
}

const NO_VERSIONS: readonly ResumeVersion[] = [];

export function useVersions(id: string | null): readonly ResumeVersion[] {
  return useStudioStore((s) => (id ? (s.versions[id] ?? NO_VERSIONS) : NO_VERSIONS));
}

export function useTrash(): readonly TrashedResume[] {
  return useStudioStore((s) => s.trash);
}
