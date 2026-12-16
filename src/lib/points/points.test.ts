import { beforeEach, describe, expect, it } from "vitest";
import { MAX_APPLICATIONS_PER_USER } from "@/config/plans";
import { createApplication, updateApplication } from "@/app/api/applications/records";
import { getDb } from "@/db/client";
import { readMigrations } from "@/db/migration-files";
import { execSql } from "@/db/testing";
import { matchEvents, points, userSettings } from "@/db/schema";
import { createUser, resetDb } from "@/lib/auth/test-helpers";
import { award, DAY_CAP, dayIn, RANK_MIN_PEOPLE, readPoints, summarize } from "./points";
import { earn } from "./types";

const DAY = 24 * 60 * 60 * 1_000;
const NOW = Date.UTC(2026, 11, 16, 12);
const TODAY = Math.floor(NOW / DAY);

describe("points", () => {
  beforeEach(resetDb);

  it("counts the day on the person's own calendar", () => {
    const lateInNewYork = Date.UTC(2026, 11, 17, 2); // Dec 16, 9 pm there
    expect(dayIn(lateInNewYork, "America/New_York")).toBe(TODAY);
    expect(dayIn(lateInNewYork, "")).toBe(TODAY + 1);
    expect(dayIn(lateInNewYork, "Not/AZone")).toBe(TODAY + 1);
  });

  it("keeps a streak alive until a day is missed, and finds the best week", () => {
    const days = [
      { day: TODAY - 1, points: 5 },
      { day: TODAY - 2, points: 3 },
      { day: TODAY - 4, points: 1 },
      { day: TODAY - 20, points: 40 },
      { day: TODAY - 19, points: 10 },
    ];
    expect(summarize(days, TODAY)).toEqual({ streak: 2, today: 0, week: 9, bestWeek: 50 });
    expect(summarize([{ day: TODAY, points: 2 }, ...days], TODAY).streak).toBe(3);
    expect(summarize([{ day: TODAY - 2, points: 2 }], TODAY).streak).toBe(0);
  });

  it("moves the page's count after a step", () => {
    const before = { streak: 4, today: 0, week: 10, bestWeek: 12, beat: null };
    expect(earn(before, "tailor")).toEqual({
      streak: 5,
      today: 10,
      week: 20,
      bestWeek: 20,
      beat: null,
    });
    expect(earn(earn(before, "swipe"), "swipe").streak).toBe(5);
  });

  it("counts each step once, caps a day, and ranks only with enough people", async () => {
    const db = await getDb();
    const ada = await createUser("ada@example.com");
    await db
      .insert(userSettings)
      .values({ userId: ada.id, updatedAt: NOW, timeZone: "Asia/Hong_Kong" });
    await award(db, ada.id, "swipe", "job-1", NOW);
    await award(db, ada.id, "swipe", "job-1", NOW);
    await award(db, ada.id, "applied", "app-1", NOW);
    await award(db, ada.id, "interview", "app-1", NOW - DAY);
    expect(await readPoints(db, ada.id, NOW)).toEqual({
      streak: 2,
      today: 21,
      week: 71,
      bestWeek: 71,
      beat: null,
    });

    for (let i = 0; i < 20; i++) await award(db, ada.id, "applied", `bulk-${i}`, NOW);
    expect((await readPoints(db, ada.id, NOW)).today).toBe(DAY_CAP);

    const others = [];
    for (let i = 0; i < RANK_MIN_PEOPLE; i++) others.push(await createUser(`p${i}@example.com`));
    for (const [i, other] of others.entries()) {
      // The first 6 earn 5 points; the other 4 earn the day's most on two days.
      const days =
        i < 6
          ? [{ day: TODAY, points: 5 }]
          : [
              { day: TODAY, points: 300 },
              { day: TODAY - 1, points: 300 },
            ];
      for (const [n, row] of days.entries()) {
        await db.insert(points).values({ userId: other.id, key: `swipe:x${i}-${n}`, ...row });
      }
    }
    // Ada's 350 beats the 6 people with 5 points, out of the 10 others.
    expect((await readPoints(db, ada.id, NOW)).beat).toBe(60);
  });

  it("gives points for what people did before points existed, once", async () => {
    const db = await getDb();
    const ada = await createUser("ada@example.com");
    const job = crypto.randomUUID();
    const event = (kind: "save" | "not_fit" | "tailor" | "open", at: number) => ({
      id: crypto.randomUUID(),
      userId: ada.id,
      kind,
      jobId: job,
      variant: "test",
      createdAt: at,
    });
    await db
      .insert(matchEvents)
      .values([
        event("open", NOW - DAY),
        event("save", NOW - DAY),
        event("save", NOW),
        event("tailor", NOW),
      ]);
    const created = await createApplication(
      ada.id,
      {
        resumeId: null,
        resumeTitle: "",
        company: "Acme",
        role: "",
        jobUrl: "",
        appliedAt: NOW,
        status: "applied",
        notes: "",
      },
      NOW,
      MAX_APPLICATIONS_PER_USER,
    );
    if (created.status !== "created") throw new Error(created.status);
    await updateApplication(ada.id, created.application.id, { status: "interview" }, NOW);
    await db.delete(points);

    const backfill = readMigrations().find((migration) =>
      migration.name.endsWith("points_backfill"),
    );
    expect(backfill).toBeDefined();
    const statements = backfill!.sql.split(/;\s*\n/).filter((part) => part.includes("insert"));
    for (let run = 0; run < 2; run++) for (const statement of statements) await execSql(statement);

    const rows = await db.select({ key: points.key, day: points.day }).from(points);
    expect(rows.map((row) => row.key).sort()).toEqual([
      `applied:${created.application.id}`,
      `interview:${created.application.id}`,
      `swipe:${job}`,
      `tailor:${job}`,
    ]);
    expect(rows.find((row) => row.key.startsWith("swipe"))?.day).toBe(TODAY - 1);
    expect((await readPoints(db, ada.id, NOW)).streak).toBe(2);
  });
});
