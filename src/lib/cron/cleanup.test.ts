import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import {
  billingLog,
  extensionTokens,
  matchCache,
  matchEvents,
  meteredCalls,
  rateLimits,
  usage,
  userSettings,
} from "@/db/schema";
import { createUser, resetDb } from "@/features/auth/lib/test-helpers";
import { CLEANUP_BATCH, RETENTION, runCleanup } from "./cleanup";

const DAY = 24 * 60 * 60 * 1_000;
const NOW = Date.UTC(2026, 10, 8, 4, 17, 0);
const context = () => ({ now: NOW, deadline: Date.now() + 30_000 });

describe("runCleanup", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("deletes only rows past their retention, and a second run finds nothing", async () => {
    const db = await getDb();
    const maya = await createUser("maya@example.com");
    await db.insert(rateLimits).values([
      { key: "import:ip:old", windowStart: NOW - RETENTION.rateLimitWindowsMs - 1, count: 3 },
      { key: "import:ip:new", windowStart: NOW - DAY, count: 1 },
    ]);
    await db.insert(userSettings).values({
      userId: maya.id,
      deletedResumes: { old: NOW - RETENTION.tombstonesMs - 1, new: NOW - DAY },
      updatedAt: NOW,
    });
    await db.insert(billingLog).values([
      {
        kind: "event",
        key: "evt_old",
        ref: "subscription.active",
        at: NOW - RETENTION.billingEventsMs - 1,
      },
      { kind: "event", key: "evt_new", ref: "subscription.active", at: NOW - DAY },
      { kind: "trial", key: "hash-old", ref: "trial", at: NOW - RETENTION.billingEventsMs - 1 },
    ]);
    const credit = (
      kind: "topup_checkout" | "topup" | "credit_spend",
      key: string,
      at: number,
    ) => ({
      kind,
      key,
      userId: maya.id,
      ref: kind === "credit_spend" ? "tailor" : "",
      cents: 500,
      at,
    });
    await db
      .insert(billingLog)
      .values([
        credit("topup_checkout", "checkout-old", NOW - RETENTION.creditCheckoutsMs - 1),
        credit("topup_checkout", "checkout-new", NOW - DAY),
        credit("credit_spend", "spend-old", NOW - RETENTION.creditSpendsMs - 1),
        credit("credit_spend", "spend-new", NOW - RETENTION.creditCheckoutsMs - 1),
        credit("topup", "pay_Old0000000000001", NOW - RETENTION.creditSpendsMs - 1),
      ]);

    const event = (kind: "impression" | "save", createdAt: number) => ({
      id: crypto.randomUUID(),
      userId: maya.id,
      kind,
      jobId: crypto.randomUUID(),
      variant: "weighted-v2",
      createdAt,
    });
    const oldImpression = event("impression", NOW - RETENTION.impressionsMs - 1);
    const oldSave = event("save", NOW - RETENTION.impressionsMs - 1);
    const newImpression = event("impression", NOW - DAY);
    await db.insert(matchEvents).values([oldImpression, oldSave, newImpression]);
    await db.insert(matchCache).values([
      {
        userId: maya.id,
        key: "k".repeat(32),
        value: {},
        createdAt: NOW - RETENTION.matchCacheMs - 1,
      },
      { userId: maya.id, key: "n".repeat(32), value: {}, createdAt: NOW - 60_000 },
    ]);
    await db.insert(meteredCalls).values([
      { userId: maya.id, kind: "pass", key: "fix:old", usesLeft: 3, expiresAt: NOW - 1 },
      { userId: maya.id, kind: "pass", key: "fix:new", usesLeft: 3, expiresAt: NOW + 60_000 },
      {
        userId: maya.id,
        kind: "result",
        key: "old",
        result: {},
        startedAt: NOW - DAY,
        expiresAt: NOW - 1,
      },
      {
        userId: maya.id,
        kind: "result",
        key: "new",
        result: {},
        startedAt: NOW,
        expiresAt: NOW + 60_000,
      },
    ]);
    const token = (hash: string, expiresAt: number) => ({
      id: crypto.randomUUID(),
      userId: maya.id,
      tokenHash: hash.repeat(43),
      createdAt: NOW - 100 * DAY,
      lastUsedAt: NOW - 95 * DAY,
      expiresAt,
    });
    await db.insert(extensionTokens).values([token("o", NOW - 1), token("n", NOW + DAY)]);

    const first = await runCleanup(context());
    expect(first).toEqual({
      stats: {
        rateLimits: 1,
        tombstones: 1,
        billingEvents: 1,
        creditLedger: 2,
        impressions: 1,
        replacedTrials: 0,
        stalePlans: 0,
        matchCache: 1,
        meteredCalls: 2,
        extensionTokens: 1,
        matchActions: 0,
        usagePeriods: 0,
      },
      complete: true,
      failed: [],
    });

    expect((await db.select().from(rateLimits)).map((row) => row.key)).toEqual(["import:ip:new"]);
    const [settings] = await db.select().from(userSettings).where(eq(userSettings.userId, maya.id));
    expect(settings?.deletedResumes).toEqual({ new: NOW - DAY });
    expect((await db.select().from(billingLog)).map((row) => row.key).sort()).toEqual([
      "checkout-new",
      "evt_new",
      "hash-old",
      "pay_Old0000000000001",
      "spend-new",
    ]);
    expect((await db.select().from(matchEvents)).map((row) => row.id).sort()).toEqual(
      [oldSave.id, newImpression.id].sort(),
    );
    expect((await db.select().from(matchCache)).map((row) => row.key)).toEqual(["n".repeat(32)]);
    expect((await db.select().from(meteredCalls)).map((row) => row.key).sort()).toEqual([
      "fix:new",
      "new",
    ]);
    expect((await db.select().from(extensionTokens)).map((row) => row.tokenHash)).toEqual([
      "n".repeat(43),
    ]);

    const second = await runCleanup(context());
    expect(second.stats).toEqual({
      rateLimits: 0,
      tombstones: 0,
      billingEvents: 0,
      creditLedger: 0,
      impressions: 0,
      replacedTrials: 0,
      stalePlans: 0,
      matchCache: 0,
      meteredCalls: 0,
      extensionTokens: 0,
      matchActions: 0,
      usagePeriods: 0,
    });
  });

  it("keeps old allowance counts, match actions and redirects only while they matter", async () => {
    const db = await getDb();
    const maya = await createUser("maya@example.com");
    const count = (period: string) => ({ subject: maya.id, feature: "tailor", period, count: 2 });
    await db
      .insert(usage)
      .values([
        count("2025-09"),
        count("2025-10"),
        count("2026-11"),
        count("trial"),
        count("cycle:2025-09-01T00:00:00.000Z"),
        count("cycle:2026-10-15T00:00:00.000Z"),
        count("week:2025-01-07T09:30:00.000Z"),
      ]);
    const action = (createdAt: number) => ({
      id: crypto.randomUUID(),
      userId: maya.id,
      kind: "open" as const,
      jobId: crypto.randomUUID(),
      variant: "weighted-v2",
      createdAt,
    });
    const oldAction = action(NOW - RETENTION.matchActionsMs - 1);
    const recentAction = action(NOW - RETENTION.matchActionsMs + DAY);
    await db.insert(matchEvents).values([oldAction, recentAction]);

    const outcome = await runCleanup(context());
    expect(outcome.stats).toMatchObject({
      matchActions: 1,
      usagePeriods: 3,
    });

    expect((await db.select().from(usage)).map((row) => row.period).sort()).toEqual([
      "2025-10",
      "2026-11",
      "cycle:2026-10-15T00:00:00.000Z",
      "trial",
    ]);
    expect((await db.select().from(matchEvents)).map((row) => row.id)).toEqual([recentAction.id]);
  });

  it("drains more than one batch", async () => {
    const db = await getDb();
    const rows = Array.from({ length: CLEANUP_BATCH + 5 }, (_, index) => ({
      key: `code:email:${index}`,
      windowStart: NOW - 3 * DAY,
      count: 1,
    }));
    await db.insert(rateLimits).values(rows);

    const outcome = await runCleanup(context());
    expect(outcome.stats.rateLimits).toBe(CLEANUP_BATCH + 5);
    expect(outcome.complete).toBe(true);
    expect(await db.select().from(rateLimits)).toHaveLength(0);
  });

  it("starts no batch once its deadline has passed", async () => {
    const db = await getDb();
    await db
      .insert(rateLimits)
      .values({ key: "import:ip:old", windowStart: NOW - 3 * DAY, count: 1 });

    const outcome = await runCleanup({ now: NOW, deadline: 0 });
    expect(outcome.complete).toBe(false);
    expect(await db.select().from(rateLimits)).toHaveLength(1);
  });
});
