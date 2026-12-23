import { vi } from "vitest";
import { ApiClientError } from "@/lib/api/client";
import { emptyResume, type Resume } from "./schema";
import type { PersistedStudio } from "./store/persisted";
import {
  RESUMES_HELD,
  type KnownResumes,
  type PutResumeOptions,
  type ResumeList,
} from "./sync/api-types";
import type { SyncApi } from "./sync/cloud-sync";

// For the store and sync tests.

export function resume(title: string, updatedAt: number): Resume {
  return { ...emptyResume(updatedAt), title };
}

export function studio(resumes: Resume[], extra: Partial<PersistedStudio> = {}): PersistedStudio {
  return {
    resumes: Object.fromEntries(resumes.map((r) => [r.id, r])),
    order: resumes.map((r) => r.id),
    activeId: resumes[0]?.id ?? null,
    reports: {},
    exportReports: {},
    step: "fix",
    versions: {},
    trash: [],
    ...extra,
  };
}

export function memoryStorage(values = new Map<string, string>()) {
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
    removeItem: (key: string) => {
      values.delete(key);
    },
  };
}

export function fakeAccount(initial: Resume[] = [], deleted: string[] = []) {
  const cloud = new Map(initial.map((r) => [r.id, structuredClone(r)]));
  const tombstones = new Set(deleted);
  const failures: Partial<Record<keyof SyncApi, ApiClientError>> = {};
  const takeFailure = (name: keyof SyncApi) => {
    const failure = failures[name];
    delete failures[name];
    if (failure) throw failure;
  };
  // Like the route: resumes at the version the browser named come back as ids only, and tailored copies past the
  // newest RESUMES_HELD that it didn't name as older ones.
  const api = {
    listResumes: vi.fn(async (known?: KnownResumes): Promise<ResumeList> => {
      takeFailure("listResumes");
      const all = [...cloud.values()];
      const same = (r: Resume) => known?.[r.id] === r.updatedAt;
      const old = [...cloud.values()]
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(RESUMES_HELD)
        .filter((r) => r.source === "tailored" && known?.[r.id] === undefined);
      return {
        ok: true as const,
        resumes: all.filter((r) => !same(r) && !old.includes(r)).map((r) => structuredClone(r)),
        deletedIds: [...tombstones],
        unchanged: all.filter(same).map((r) => r.id),
        older: old.map(({ id, title, updatedAt, createdAt }) => ({
          id,
          title,
          updatedAt,
          tailor: { jobTitle: "", company: "", createdAt },
          letter: false,
        })),
      };
    }),
    getResume: vi.fn(async (id: string) => {
      takeFailure("getResume");
      const found = cloud.get(id);
      if (!found) throw new ApiClientError("not_found", "Not found.", 404);
      return { ok: true as const, resume: structuredClone(found) };
    }),
    putResume: vi.fn(async (next: Resume, options?: PutResumeOptions) => {
      takeFailure("putResume");
      if (tombstones.has(next.id)) return { ok: true as const, deleted: true };
      const current = cloud.get(next.id);
      const base = options?.base;
      if (current?.updatedAt === next.updatedAt) return { ok: true as const, deleted: false };
      if (
        current &&
        (next.updatedAt < current.updatedAt || (base !== undefined && base !== current.updatedAt))
      ) {
        return { ok: true as const, deleted: false, stale: true };
      }
      cloud.set(next.id, structuredClone(next));
      return { ok: true as const, deleted: false };
    }),
    deleteResume: vi.fn(async (id: string) => {
      takeFailure("deleteResume");
      if (!cloud.delete(id)) throw new ApiClientError("not_found", "Not found.", 404);
      tombstones.add(id);
      return { ok: true as const };
    }),
  } satisfies SyncApi;
  const queueFailure = (name: keyof SyncApi, error: ApiClientError) => {
    failures[name] = error;
  };
  const deleteElsewhere = (id: string) => {
    cloud.delete(id);
    tombstones.add(id);
  };
  return { api, cloud, tombstones, queueFailure, deleteElsewhere };
}
