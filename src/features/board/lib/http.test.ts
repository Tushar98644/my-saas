import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetBurstLimitsForTests } from "@/lib/limits/burst-limit";
import { HOUR_MS } from "@/lib/time";
import { BOARD_LIMITS, limitBoard } from "./http";

// Nothing here may reach the database.
vi.mock("@/db/client", () => ({
  getDb: () => {
    throw new Error("asked the database");
  },
}));

const from = (ip: string) =>
  new Request("https://otto.example/api/board", { headers: { "x-forwarded-for": ip } });

describe("the board's limit", () => {
  beforeEach(resetBurstLimitsForTests);

  it("stops one network past its hour's questions, and says when the next hour starts", () => {
    const now = 10 * HOUR_MS + 60_000;
    for (let i = 0; i < BOARD_LIMITS.perIpPerHour; i++)
      expect(limitBoard(from("203.0.113.9"), now)).toBeNull();
    expect(limitBoard(from("203.0.113.9"), now)).toEqual({
      allowed: false,
      remaining: 0,
      retryAfterMs: HOUR_MS - 60_000,
    });
    expect(limitBoard(from("198.51.100.7"), now)).toBeNull();
    expect(limitBoard(from("203.0.113.9"), now + HOUR_MS)).toBeNull();
  });
});
