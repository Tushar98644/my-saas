import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { me } = vi.hoisted(() => ({ me: vi.fn() }));
vi.mock("@/lib/api/account", () => ({ accountApi: { me } }));

const ADA = "aaaaaaaa-0000-4000-8000-000000000000";
const BOB = "bbbbbbbb-0000-4000-8000-000000000000";
const answer = (id: string) => ({ user: { id, email: `${id}@x.test`, plan: "pro" }, usage: null });

let page: { cookie: string };
const kept = new Map<string, string>();

function keep(id: string, ageMs: number) {
  kept.set("otto.me.1", JSON.stringify({ at: Date.now() - ageMs, me: answer(id) }));
}

// The store lives in the module: each visit starts with a fresh page.
async function open(at: string) {
  vi.resetModules();
  const store = await import("./use-me");
  store.loadMeFor(at);
  const first = store.meSnapshot().me?.user?.id ?? null;
  await vi.waitFor(() => expect(store.meSnapshot().status).toBe("ready"));
  return { first, then: store.meSnapshot().me?.user?.id ?? null };
}

beforeEach(() => {
  kept.clear();
  page = { cookie: `otto_si=${ADA.slice(0, 8)}` };
  const localStorage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  };
  vi.stubGlobal("document", page);
  vi.stubGlobal("location", { protocol: "https:" });
  vi.stubGlobal("localStorage", localStorage);
  vi.stubGlobal("window", { localStorage });
  me.mockReset().mockResolvedValue(answer(ADA));
});
afterEach(() => vi.unstubAllGlobals());

describe("the kept account answer", () => {
  it("shows the person at once and asks nothing while it is fresh", async () => {
    keep(ADA, 60_000);
    expect(await open("/")).toEqual({ first: ADA, then: ADA });
    expect(me).not.toHaveBeenCalled();
  });

  it("is asked again when old, or from a clock that was ahead", async () => {
    keep(ADA, 10 * 60_000);
    expect((await open("/")).first).toBe(ADA);
    keep(ADA, -60 * 60_000);
    expect((await open("/")).first).toBe(ADA);
    expect(me).toHaveBeenCalledTimes(2);
  });

  it("never shows somebody else's", async () => {
    page.cookie = `otto_si=${BOB.slice(0, 8)}`;
    keep(ADA, 1_000);
    me.mockResolvedValue(answer(BOB));
    expect(await open("/")).toEqual({ first: null, then: BOB });
  });

  it("is not trusted where people sign in or come back from paying", async () => {
    for (const path of ["/login", "/fr/login", "/account"]) {
      keep(ADA, 1_000);
      expect((await open(path)).first).toBeNull();
    }
    expect(me).toHaveBeenCalledTimes(3);
  });
});
