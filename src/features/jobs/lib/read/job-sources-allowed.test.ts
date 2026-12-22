import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { jobBoards } from "@/db/schema";
import { resetDb } from "@/features/auth/lib/test-helpers";
import { JOB_SOURCES } from "../types";

beforeEach(resetDb);

// A source added to the code but not to the table's CHECK stopped a whole daily run (2026-12-20): every collector
// seeds all boards in one insert, so one refused row means no job is read that day.
describe("job sources", () => {
  it("lets the database keep a board of every source the code reads", async () => {
    const db = await getDb();
    const refused: string[] = [];
    for (const source of JOB_SOURCES) {
      await db
        .insert(jobBoards)
        .values({ source, token: "allowed-source-test" })
        .catch(() => refused.push(source));
    }
    expect(
      refused,
      "add a migration that widens job_boards_source_check, with `alter table if exists`: production has no job tables",
    ).toEqual([]);
  });
});
