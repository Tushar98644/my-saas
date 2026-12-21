import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { rateLimits } from "@/db/schema";
import { resetDb } from "@/features/auth/lib/test-helpers";
import type { CronResponse } from "@/lib/cron/run";
import { resetEnvForTests } from "@/lib/env";
import { GET as cleanup, POST as cleanupPost } from "./cleanup/route";

const SECRET = "cron-secret-for-tests-0123456789";
const DAY = 24 * 60 * 60 * 1_000;

function call(path: string, authorization?: string) {
  return new Request(`http://localhost${path}`, {
    headers: authorization === undefined ? {} : { authorization },
  });
}

describe("/api/cron/*", () => {
  beforeEach(async () => {
    await resetDb();
    process.env.CRON_SECRET = SECRET;
    resetEnvForTests();
  });

  afterEach(() => {
    delete process.env.CRON_SECRET;
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
    resetEnvForTests();
  });

  it("runs the cleanup for Vercel Cron (GET) and manual calls (POST)", async () => {
    const db = await getDb();
    await db
      .insert(rateLimits)
      .values({ key: "import:ip:old", windowStart: Date.now() - 3 * DAY, count: 1 });

    const res = await cleanup(call("/api/cron/cleanup", `Bearer ${SECRET}`));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = (await res.json()) as CronResponse;
    expect(body).toMatchObject({
      ok: true,
      job: "cleanup",
      complete: true,
      stats: { rateLimits: 1 },
    });

    const again = await cleanupPost(
      new Request("http://localhost/api/cron/cleanup", {
        method: "POST",
        headers: { authorization: `Bearer ${SECRET}` },
      }),
    );
    expect(((await again.json()) as CronResponse).stats.rateLimits).toBe(0);
  });
});
