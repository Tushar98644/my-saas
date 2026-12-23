import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "@/lib/api/client";
import type { ApiErrorBody, EmptyOk, ResumesResponse } from "@/lib/api/types";
import { cookieJar, resetDb, setPlan, signInAs } from "@/features/auth/lib/test-helpers";
import { emptyResume, type Resume } from "@/features/resume/lib/schema";
import type { useStudioStore } from "@/features/resume/lib/store/resume-store";
import type {
  KnownResumes,
  PutResumeOptions,
  PutResumeResult,
  ResumeAnswer,
  ResumeList,
} from "@/features/resume/lib/sync/api-types";
import {
  startCloudSync,
  type CloudSync,
  type SyncApi,
} from "@/features/resume/lib/sync/cloud-sync";
import { createLedger } from "@/features/resume/lib/sync/ledger";
import { memoryStorage } from "@/features/resume/lib/test-helpers";

import { DELETE, GET as GET_ONE, PUT } from "./[id]/route";
import { GET, POST } from "./route";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);

type StudioStore = typeof useStudioStore;

const context = (id: string) => ({ params: Promise.resolve({ id }) });

async function unwrap<T>(res: Response): Promise<T> {
  const body = (await res.json()) as T | ApiErrorBody;
  if ((body as ApiErrorBody).ok === false) {
    const { code, message } = (body as ApiErrorBody).error;
    throw new ApiClientError(code, message, res.status);
  }
  return body as T;
}

function routeApi() {
  return {
    listResumes: vi.fn(async (known?: KnownResumes) => {
      if (!known) return unwrap<ResumeList>(await GET());
      const req = new Request("http://localhost/api/resumes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ known }),
      });
      return unwrap<ResumeList>(await POST(req));
    }),
    putResume: vi.fn(async (resume: Resume, options?: PutResumeOptions) => {
      const query = options?.base === undefined ? "" : `?base=${options.base}`;
      const req = new Request(`http://localhost/api/resumes/${resume.id}${query}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(resume),
      });
      return unwrap<PutResumeResult>(await PUT(req, context(resume.id)));
    }),
    getResume: vi.fn(async (id: string) => {
      const req = new Request(`http://localhost/api/resumes/${id}`);
      return unwrap<ResumeAnswer>(await GET_ONE(req, context(id)));
    }),
    deleteResume: vi.fn(async (id: string) => {
      const req = new Request(`http://localhost/api/resumes/${id}`, { method: "DELETE" });
      return unwrap<EmptyOk>(await DELETE(req, context(id)));
    }),
  } satisfies SyncApi;
}

async function freshStore(): Promise<StudioStore> {
  vi.resetModules();
  return (await import("@/features/resume/lib/store/resume-store")).useStudioStore;
}

const running: CloudSync[] = [];

function device(store: StudioStore, userId: string) {
  const ledger = createLedger(memoryStorage());
  const api = routeApi();
  const onDeletedElsewhere = vi.fn();
  const startSession = () => {
    const sync = startCloudSync({
      userId,
      api,
      store,
      ledger,
      debounceMs: 60_000,
      onDeletedElsewhere,
      warn: () => {},
    });
    running.push(sync);
    return sync;
  };
  return { store, api, ledger, onDeletedElsewhere, startSession };
}

const uploadedIds = (api: ReturnType<typeof routeApi>) =>
  api.putResume.mock.calls.map(([resume]) => resume.id);

async function cloudState(): Promise<{ ids: string[]; deletedIds: string[] }> {
  const { resumes, deletedIds } = await unwrap<ResumesResponse>(await GET());
  return { ids: resumes.map((r) => r.id).sort(), deletedIds };
}

beforeEach(async () => {
  await resetDb();
  cookieJar.clear();
});

afterEach(() => {
  for (const sync of running.splice(0)) sync.stop();
});

async function signedInDevices() {
  const user = await setPlan(await signInAs("ada@example.com"), "pro");
  const laptop = device(await freshStore(), user.id);
  const phone = device(await freshStore(), user.id);
  return { laptop, phone };
}

describe("Free's resume limit in sync", () => {
  it("backs up the first resume and keeps a second one in the browser, asking only once per version", async () => {
    const user = await signInAs("ada@example.com");
    const laptop = device(await freshStore(), user.id);
    const first = { ...emptyResume(1_000), title: "First" };
    const second = { ...emptyResume(2_000), title: "Second" };
    laptop.store.getState().addResume(first);
    laptop.store.getState().addResume(second);
    const session = laptop.startSession();
    await session.flush();

    expect((await cloudState()).ids).toHaveLength(1);
    expect(Object.keys(laptop.store.getState().resumes)).toHaveLength(2);
    const sent = laptop.api.putResume.mock.calls.length;
    await session.flush();
    expect(laptop.api.putResume.mock.calls.length).toBe(sent);

    const [backedUp] = (await cloudState()).ids;
    laptop.store.getState().updateResume(backedUp!, (r) => ({ ...r, title: "First, edited" }));
    await session.flush();
    expect((await cloudState()).ids).toEqual([backedUp]);
  });
});

describe("resume deletions across devices", () => {
  it("a resume deleted on one device is dropped by the next sign-in elsewhere, not restored", async () => {
    const { laptop, phone } = await signedInDevices();
    const cv = { ...emptyResume(1_000), title: "CV" };
    const cover = { ...emptyResume(1_000), title: "Cover letter version" };
    laptop.store.getState().addResume(cv);
    laptop.store.getState().addResume(cover);
    const laptopSession = laptop.startSession();
    await laptopSession.flush();

    const phoneSession = phone.startSession();
    await phoneSession.flush();
    expect(Object.keys(phone.store.getState().resumes).sort()).toEqual([cv.id, cover.id].sort());
    phoneSession.stop();

    laptop.store.getState().removeResume(cv.id);
    await laptopSession.flush();
    expect(await cloudState()).toEqual({ ids: [cover.id], deletedIds: [cv.id] });

    phone.store.getState().updateResume(cv.id, (r) => ({ ...r, title: "CV, edited on the phone" }));
    phone.store.getState().setActive(cv.id);
    phone.api.putResume.mockClear();
    await phone.startSession().flush();

    expect(phone.store.getState().resumes[cv.id]).toBeUndefined();
    expect(phone.store.getState().activeId).toBe(cover.id);
    expect(uploadedIds(phone.api)).not.toContain(cv.id);
    expect(phone.api.deleteResume).not.toHaveBeenCalled();
    expect(phone.onDeletedElsewhere).toHaveBeenCalledExactlyOnceWith({
      ids: [cv.id],
      wasActive: true,
    });
    expect(await cloudState()).toEqual({ ids: [cover.id], deletedIds: [cv.id] });
  });

  it("a save that races a deletion is refused, and the saving device drops its copy", async () => {
    const { laptop, phone } = await signedInDevices();
    const cv = { ...emptyResume(1_000), title: "CV" };
    const other = { ...emptyResume(1_000), title: "Other" };
    laptop.store.getState().addResume(cv);
    laptop.store.getState().addResume(other);
    const laptopSession = laptop.startSession();
    await laptopSession.flush();
    const phoneSession = phone.startSession();
    await phoneSession.flush();
    phone.store.getState().setActive(other.id);

    laptop.store.getState().removeResume(cv.id);
    await laptopSession.flush();
    phone.store.getState().updateResume(cv.id, (r) => ({ ...r, title: "Edited on the phone" }));
    await phoneSession.flush();

    expect(uploadedIds(phone.api)).toEqual([cv.id]);
    expect(phone.store.getState().resumes[cv.id]).toBeUndefined();
    expect(phone.store.getState().activeId).toBe(other.id);
    expect(phone.onDeletedElsewhere).toHaveBeenCalledExactlyOnceWith({
      ids: [cv.id],
      wasActive: false,
    });
    expect(phone.api.deleteResume).not.toHaveBeenCalled();
    expect(await cloudState()).toEqual({ ids: [other.id], deletedIds: [cv.id] });

    await phoneSession.flush();
    expect(uploadedIds(phone.api)).toEqual([cv.id]);
  });
});

describe("a resume edited on two devices before they synced", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  async function syncedOnBoth() {
    const { laptop, phone } = await signedInDevices();
    const cv = { ...emptyResume(1_000), title: "CV" };
    laptop.store.getState().addResume(cv);
    const laptopSession = laptop.startSession();
    await laptopSession.flush();
    const phoneSession = phone.startSession();
    await phoneSession.flush();
    return { laptop, phone, laptopSession, phoneSession, cv };
  }

  const summaryOf = async (id: string) =>
    (await unwrap<ResumesResponse>(await GET())).resumes.find((r) => r.id === id)?.summary;

  it("keeps the phone's offline edit as a saved version instead of losing it", async () => {
    const { laptop, phone, laptopSession, phoneSession, cv } = await syncedOnBoth();
    vi.useFakeTimers({ toFake: ["Date"] });
    const now = Date.now();

    vi.setSystemTime(now + 1_000);
    phone.store
      .getState()
      .updateResume(cv.id, (r) => ({ ...r, summary: "Written offline on the phone" }));
    vi.setSystemTime(now + 2_000);
    laptop.store
      .getState()
      .updateResume(cv.id, (r) => ({ ...r, summary: "Written on the laptop" }));
    await laptopSession.flush();
    await phoneSession.flush();
    expect(await summaryOf(cv.id)).toBe("Written on the laptop");

    await phoneSession.flush();
    const state = phone.store.getState();
    expect(state.resumes[cv.id]?.summary).toBe("Written on the laptop");
    expect(state.versions[cv.id]?.[0]?.name).toBe("Edits on this device");
    expect(state.versions[cv.id]?.[0]?.resume.summary).toBe("Written offline on the phone");
  });

  it("keeps the laptop's edit when a phone with its clock ahead saves over it", async () => {
    const { laptop, phone, laptopSession, phoneSession, cv } = await syncedOnBoth();
    vi.useFakeTimers({ toFake: ["Date"] });
    const now = Date.now();

    vi.setSystemTime(now + 10 * 60_000);
    phone.store.getState().updateResume(cv.id, (r) => ({ ...r, summary: "Phone, clock ahead" }));
    vi.setSystemTime(now + 1_000);
    laptop.store
      .getState()
      .updateResume(cv.id, (r) => ({ ...r, summary: "Written on the laptop" }));
    await laptopSession.flush();
    await phoneSession.flush();
    expect(await summaryOf(cv.id)).toBe("Written on the laptop");

    await phoneSession.flush();
    expect(await summaryOf(cv.id)).toBe("Phone, clock ahead");
    const kept = phone.store.getState().versions[cv.id]?.[0];
    expect(kept?.name).toBe("Edits from another device");
    expect(kept?.resume.summary).toBe("Written on the laptop");
  });
});
