import { describe, expect, it } from "vitest";
import { R2Budget, R2BudgetError, type UsageNotes } from "./budget";

const NOW = Date.UTC(2026, 11, 20, 6);

function notes(...keys: string[]): UsageNotes & { all: Set<string> } {
  const all = new Set(keys);
  return {
    all,
    keys: async () => [...all],
    note: async (key) => void all.add(key),
    drop: async (key) => void all.delete(key),
  };
}
const budget = (store: UsageNotes, limit: number, writer = "run") =>
  new R2Budget(store, writer, limit, () => NOW);

describe("R2 write budget", () => {
  it("notes its writes in growing blocks before it sends them", async () => {
    const store = notes();
    const mine = budget(store, 10_000);
    await Promise.all(Array.from({ length: 60 }, () => mine.spend()));
    expect([...store.all]).toEqual(["usage/2026-12-20/run-0_50", "usage/2026-12-20/run-1_250"]);
  });

  it("books a writer's plan in one note, and more only past the plan", async () => {
    const store = notes();
    const mine = budget(store, 10_000);
    await mine.room(700);
    expect(store.all.size).toBe(0);
    await Promise.all(Array.from({ length: 700 }, () => mine.spend()));
    expect([...store.all]).toEqual(["usage/2026-12-20/run-0_700"]);
    await mine.spend();
    expect([...store.all]).toEqual(["usage/2026-12-20/run-0_700", "usage/2026-12-20/run-1_250"]);
    const small = notes();
    const few = budget(small, 10_000);
    await few.room(3);
    for (let n = 0; n < 5; n++) await few.spend();
    expect([...small.all]).toEqual(["usage/2026-12-20/run-0_50"]);
  });

  it("counts every writer of the last 31 days and drops older notes", async () => {
    const store = notes("usage/2026-12-01/a-0_600", "usage/2026-11-01/b-0_9000");
    await budget(store, 1_000).room(400);
    await expect(budget(store, 1_000).room(401)).rejects.toBeInstanceOf(R2BudgetError);
    expect([...store.all]).toEqual(["usage/2026-12-01/a-0_600"]);
  });

  it("stops writing at the limit, but for the job database's save", async () => {
    const store = notes("usage/2026-12-19/a-0_980");
    await expect(budget(store, 1_000).spend()).rejects.toBeInstanceOf(R2BudgetError);
    await expect(budget(store, 1_000, "db").spend(true)).resolves.toBeUndefined();
  });
});
