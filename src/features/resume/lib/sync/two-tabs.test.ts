import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Resume } from "@/features/resume/lib/schema";
import { fakeAccount, memoryStorage, resume } from "@/features/resume/lib/test-helpers";
import { RESUMES_HELD, type OlderCopy } from "./api-types";

// Tabs of one browser: each has its own modules and window, all share one localStorage, and a save reaches the others
// as a storage event. The phone is whatever changes the account directly.

const USER = "user-1";
const DAY = 24 * 60 * 60_000;
const START = 100 * DAY;
const SAVED_MS = 500;
const UPLOADED_MS = 6_000;

let storage: ReturnType<typeof memoryStorage>;
let tabs: { window: EventTarget; stop: () => void }[];
let undelivered: boolean;

beforeEach(() => {
  vi.useFakeTimers({ now: START });
  tabs = [];
  undelivered = false;
  const memory = memoryStorage();
  storage = {
    ...memory,
    setItem: (key, value) => {
      memory.setItem(key, value);
      if (undelivered) return;
      queueMicrotask(() => {
        for (const { window } of tabs)
          window.dispatchEvent(Object.assign(new Event("storage"), { key }));
      });
    },
  };
});

afterEach(() => {
  for (const tab of tabs) tab.stop();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const later = (ms: number) => vi.advanceTimersByTimeAsync(ms);

async function openTab(api: ReturnType<typeof fakeAccount>["api"], userId = USER) {
  vi.resetModules();
  const window = Object.assign(new EventTarget(), { localStorage: storage });
  vi.stubGlobal("window", window);
  const { useStudioStore, flushStudio } = await import("@/features/resume/lib/store/resume-store");
  const { cloudVersions, knownVersions, releaseBackedUp, startCloudSync } =
    await import("./cloud-sync");
  const { createLedger } = await import("./ledger");
  await useStudioStore.persist.rehydrate();
  const ledger = createLedger(storage);
  const seen = { older: [] as OlderCopy[], conflicts: 0 };
  const sync = startCloudSync({
    userId,
    api,
    store: useStudioStore,
    ledger,
    onOlder: (copies) => (seen.older = copies),
    onConflict: () => (seen.conflicts += 1),
    warn: () => {},
  });
  const tab = { window, stop: sync.stop };
  tabs.push(tab);
  const store = () => useStudioStore.getState();
  return {
    store,
    sync,
    seen,
    flushStudio,
    ledger,
    title: (id: string) => store().resumes[id]?.title,
    older: () => seen.older.map(({ id }) => id).filter((id) => !store().resumes[id]),
    kept: (id: string) => (store().versions[id] ?? []).map(({ resume: { title } }) => title),
    write: (id: string, title: string) =>
      store().updateResume(id, (current) => ({ ...current, title })),
    signOut: async () => {
      await sync.flush();
      // As signOutAndRelease does it (use-cloud-sync.ts).
      const own = createLedger(storage);
      const known = knownVersions(
        Object.values(store().resumes),
        (id) => own.ownerOf(id) === userId,
      );
      const cloud = cloudVersions(await api.listResumes(known), known);
      sync.stop();
      releaseBackedUp({ userId, store: useStudioStore, ledger: own, cloud });
      flushStudio();
    },
    close: () => {
      window.dispatchEvent(new Event("pagehide"));
      sync.stop();
      tabs.splice(tabs.indexOf(tab), 1);
    },
  };
}

const copies = (count: number): Resume[] =>
  Array.from({ length: count }, (_, i) => ({
    ...resume(`Copy ${i}`, 1_000 + i),
    source: "tailored",
  }));

function account(count: number) {
  const all = copies(count);
  const fake = fakeAccount(all);
  const phone = (id: string, title: string) =>
    fake.cloud.set(id, { ...fake.cloud.get(id)!, title, updatedAt: Date.now() });
  return { ...fake, all, oldest: all[0]!, phone };
}

// A tab that has every copy whole, the oldest too: the one past RESUMES_HELD was made here after the list was read.
async function tabWithEveryCopy(fake: ReturnType<typeof account>) {
  const tab = await openTab(fake.api);
  await tab.sync.flush();
  tab.store().addResume({ ...resume("Newest", Date.now()), source: "tailored" });
  await later(UPLOADED_MS);
  expect(fake.cloud.size).toBe(RESUMES_HELD + 1);
  expect(tab.title(fake.oldest.id)).toBe("Copy 0");
  return tab;
}

const offline = async (fake: ReturnType<typeof account>, work: () => Promise<void> | void) => {
  const put = fake.api.putResume.getMockImplementation()!;
  fake.api.putResume.mockImplementation(() => Promise.reject(new Error("offline")));
  await work();
  fake.api.putResume.mockImplementation(put);
};

describe("more tailored copies than a browser holds", () => {
  it("lists the oldest by name and brings one whole when it's opened, sending nothing", async () => {
    const fake = account(RESUMES_HELD + 2);
    const { api, cloud, all, oldest } = fake;
    const tab = await openTab(api);
    await tab.sync.flush();
    expect(Object.keys(tab.store().resumes)).toHaveLength(RESUMES_HELD);
    expect(tab.older().sort()).toEqual([oldest.id, all[1]!.id].sort());

    expect(await tab.sync.bring(oldest.id)).toBe(true);
    expect(tab.store().resumes[oldest.id]).toEqual(oldest);
    await tab.sync.refresh(0);
    await later(UPLOADED_MS);
    // Still here after another read of the list, and nothing went back to the account.
    expect(tab.store().resumes[oldest.id]).toEqual(oldest);
    expect(api.putResume).not.toHaveBeenCalled();
    expect(api.deleteResume).not.toHaveBeenCalled();

    tab.write(oldest.id, "Renamed");
    await later(UPLOADED_MS);
    expect(cloud.get(oldest.id)?.title).toBe("Renamed");
    expect(cloud.size).toBe(all.length);
  });

  it("lets go only of copies the account holds as they are here, and never deletes one there", async () => {
    const fake = account(RESUMES_HELD + 5);
    const { api, cloud, all } = fake;
    const [active, versioned, edited, plain] = all as [Resume, Resume, Resume, Resume];
    // Everything is already here, as in a browser from before the copies were let go of.
    const before = await openTab(api);
    await before.sync.flush();
    before.store().mergeFromCloud(all);
    before.ledger.assign(
      all.map(({ id }) => id),
      USER,
    );
    before.ledger.markSynced(all.map(({ id, updatedAt }) => [id, updatedAt] as const));
    before.store().setActive(active.id);
    before.store().saveVersion(versioned.id, "Before");
    const onlyHere: Resume = { ...resume("Only here", 500), source: "tailored" };
    await offline(fake, async () => {
      before.write(edited.id, "Edited offline");
      before.store().mergeFromCloud([onlyHere]);
      await later(SAVED_MS);
    });

    await before.sync.refresh(0);
    await later(UPLOADED_MS);

    for (const kept of [active, versioned, edited, onlyHere])
      expect(before.title(kept.id)).toBeDefined();
    expect(before.title(plain.id)).toBeUndefined();
    expect(before.older()).toContain(plain.id);
    expect(before.store().trash).toEqual([]);
    expect(api.deleteResume).not.toHaveBeenCalled();
    expect(before.ledger.buried(USER)).toEqual([]);
    expect(cloud.size).toBe(all.length + 1);
    expect(cloud.get(edited.id)?.title).toBe("Edited offline");
  });
});

describe("two tabs and a phone", () => {
  it("keeps the phone's edit when both tabs send a copy only one of them opened", async () => {
    const fake = account(RESUMES_HELD + 5);
    const { api, oldest, phone, cloud } = fake;
    const dashboard = await openTab(api);
    await dashboard.sync.flush();
    const studio = await openTab(api);
    await studio.sync.flush();
    await studio.sync.bring(oldest.id);
    studio.store().setActive(oldest.id);
    await later(SAVED_MS);
    expect(dashboard.title(oldest.id)).toBe("Copy 0");

    await offline(fake, async () => {
      studio.write(oldest.id, "Laptop");
      await later(SAVED_MS);
    });
    phone(oldest.id, "Phone");
    await later(1_000);
    studio.write(oldest.id, "Laptop, later");
    await later(SAVED_MS);
    await Promise.all([dashboard.sync.flush(), studio.sync.flush()]);
    await later(UPLOADED_MS * 2);

    expect(cloud.get(oldest.id)?.title).toBe("Laptop, later");
    for (const tab of [dashboard, studio]) expect(tab.kept(oldest.id)).toContain("Phone");
  });

  async function openCopyLetGoElsewhere(ms: number) {
    const fake = account(RESUMES_HELD);
    const { api, oldest } = fake;
    const studio = await tabWithEveryCopy(fake);
    // Open since before the copy was, so another resume is theirs, and they haven't read the list yet.
    api.listResumes.mockRejectedValueOnce(new Error("offline"));
    const third = await openTab(api);
    await third.sync.flush();
    api.listResumes.mockRejectedValueOnce(new Error("offline"));
    const dashboard = await openTab(api);
    await dashboard.sync.flush();
    studio.store().setActive(oldest.id);
    await later(SAVED_MS);

    await dashboard.sync.flush();
    expect(dashboard.title(oldest.id)).toBeUndefined();
    await later(ms);
    dashboard.close();
    third.close();
    expect(studio.title(oldest.id)).toBe("Copy 0");
    return { ...fake, studio };
  }

  it.each([10, 1_000, UPLOADED_MS])(
    "notices a conflict on the open copy after a tab let it go and closed %i ms later",
    async (ms) => {
      const { studio, oldest, phone, cloud } = await openCopyLetGoElsewhere(ms);
      phone(oldest.id, "Phone");
      await later(10);
      studio.write(oldest.id, "Laptop");
      await later(UPLOADED_MS * 3);
      expect(studio.seen.conflicts).toBe(1);
      expect(studio.kept(oldest.id)).toEqual(["Phone"]);
      expect(cloud.get(oldest.id)?.title).toBe("Laptop");
    },
  );

  it.each([10, 1_000, UPLOADED_MS])(
    "leaves nothing for the next person when signing out %i ms after a tab let the open copy go",
    async (ms) => {
      const { studio } = await openCopyLetGoElsewhere(ms);
      await studio.signOut();
      expect(studio.store().resumes).toEqual({});
      studio.close();

      const next = fakeAccount();
      const other = await openTab(next.api, "user-2");
      await other.sync.flush();
      await later(UPLOADED_MS);
      expect([...next.cloud.keys()]).toEqual([]);
    },
  );

  it.each(["before", "after"])(
    "keeps an edit made in another tab just %s the copy is let go, even when that tab closes at once",
    async (when) => {
      const fake = account(RESUMES_HELD);
      const { api, oldest, cloud } = fake;
      const editing = await tabWithEveryCopy(fake);
      await later(SAVED_MS);
      const list = api.listResumes.getMockImplementation()!;
      let answer = () => {};
      api.listResumes.mockImplementation(async (known) => {
        const listed = await list(known);
        await new Promise<void>((resolve) => (answer = resolve));
        return listed;
      });
      const reading = await openTab(api);
      expect(reading.title(oldest.id)).toBe("Copy 0");
      await later(0);
      api.listResumes.mockImplementation(list);

      const rename = () => {
        editing.write(oldest.id, "Renamed");
        editing.flushStudio();
      };
      // The save is in storage, its event still on the way.
      undelivered = true;
      if (when === "before") rename();
      answer();
      await reading.sync.flush();
      if (when === "after") rename();
      undelivered = false;
      editing.close();
      await later(UPLOADED_MS);
      await reading.sync.refresh(0);
      await later(UPLOADED_MS);

      const after = await openTab(api);
      await after.sync.flush();
      await later(UPLOADED_MS);
      expect(cloud.get(oldest.id)?.title).toBe("Renamed");
    },
  );

  it("shows a copy another tab let go of among the older ones, without reading the list again", async () => {
    const fake = account(RESUMES_HELD);
    const { api, oldest } = fake;
    const first = await tabWithEveryCopy(fake);
    expect(first.older()).toEqual([]);
    const second = await openTab(api);
    const reads = api.listResumes.mock.calls.length;
    await second.sync.flush();
    await later(SAVED_MS);
    expect(first.title(oldest.id)).toBeUndefined();
    expect(first.older()).toEqual([oldest.id]);
    expect(api.listResumes.mock.calls.length - reads).toBeLessThanOrEqual(1);

    // Deleted there, it leaves both lists.
    await second.sync.bring(oldest.id);
    await later(SAVED_MS);
    second.store().removeResume(oldest.id);
    await later(SAVED_MS);
    expect(first.older()).toEqual([]);
    expect(second.older()).toEqual([]);
  });

  it("keeps the phone's edit when one tab takes it in while another is still being typed in", async () => {
    const fake = account(2);
    const { api, oldest, phone, cloud } = fake;
    const typing = await openTab(api);
    await typing.sync.flush();
    typing.store().setActive(oldest.id);
    const reading = await openTab(api);
    await reading.sync.flush();
    await later(SAVED_MS);

    phone(oldest.id, "Phone");
    await later(100);
    typing.write(oldest.id, "Laptop");
    await reading.sync.refresh(0);
    await later(UPLOADED_MS * 3);

    expect(cloud.get(oldest.id)?.title).toBe("Laptop");
    for (const tab of [typing, reading]) expect(tab.kept(oldest.id)).toContain("Phone");
  });
});
