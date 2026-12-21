import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { users, userSettings } from "@/db/schema";
import { execSql } from "@/db/testing";
import type { ApiErrorBody } from "@/lib/api/types";
import { cookieJar, resetDb, signInAs } from "@/features/auth/lib/test-helpers";
import { saveSetupDefaults } from "@/features/onboarding/lib/records";
import { NO_SETUP, type AccountSetupResponse } from "@/features/onboarding/lib/types";
import { GET, PUT } from "./route";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);

const JSON_TYPE = { "content-type": "application/json" };

function putRaw(body: BodyInit, headers: Record<string, string> = JSON_TYPE) {
  return PUT(new Request("http://localhost/api/setup", { method: "PUT", headers, body }));
}

const put = (payload: unknown, headers?: Record<string, string>) =>
  putRaw(JSON.stringify(payload), headers);

async function setupOf(res: Response): Promise<AccountSetupResponse["setup"]> {
  return ((await res.json()) as AccountSetupResponse).setup;
}

async function errorOf(res: Response): Promise<ApiErrorBody["error"]> {
  return ((await res.json()) as ApiErrorBody).error;
}

async function setupRows() {
  return (await getDb()).select().from(userSettings);
}

const PLACE = { country: "GB", from: "device", timeZone: "Europe/London" } as const;

describe("/api/setup when something fails", () => {
  beforeEach(async () => {
    await resetDb();
    cookieJar.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("keeps the setup as it was when a save fails", async () => {
    await signInAs("ines@example.com");
    const before = await setupOf(await put({ step: "skipped" }));
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    await execSql(
      "create function fail_write() returns trigger language plpgsql as $$ begin raise exception 'disk full'; end $$",
    );
    await execSql(
      "create trigger fail_write before insert or update on public.user_settings for each row execute function fail_write()",
    );
    let res: Response;
    try {
      res = await put({ step: "saved", checklist: "hidden" });
    } finally {
      await execSql("drop trigger fail_write on public.user_settings");
      await execSql("drop function fail_write()");
    }
    expect(res.status).toBe(500);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await errorOf(res)).toEqual({
      code: "server_error",
      message: "Couldn't save that. Please try again.",
    });
    expect(JSON.stringify(logged.mock.calls)).toContain("setup.save_failed");
    expect(await setupOf(await GET())).toEqual(before);
  });
});

describe("/api/setup input", () => {
  beforeEach(async () => {
    await resetDb();
    cookieJar.clear();
  });

  it("ignores fields it doesn't know, so a change can't touch the plan", async () => {
    const user = await signInAs("ines@example.com");
    const res = await put({ step: "saved", plan: "max", userId: crypto.randomUUID() });
    expect(res.status).toBe(200);
    expect(await setupOf(res)).toMatchObject({ stepOutcome: "saved" });
    const [row] = await (await getDb()).select().from(users).where(eq(users.id, user.id));
    expect(row?.plan).toBe("free");
    const rows = await setupRows();
    expect(rows.map((setup) => setup.userId)).toEqual([user.id]);
  });
});

describe("/api/setup changes", () => {
  beforeEach(async () => {
    await resetDb();
    cookieJar.clear();
  });

  it("confirms on an account with no guess and leaves everything blank", async () => {
    await signInAs("ines@example.com");
    expect(await setupOf(await put({ guess: "confirmed" }))).toEqual(NO_SETUP);
    expect(await setupRows()).toHaveLength(1);
  });

  it("shows the checklist on a fresh account without hiding or answering anything", async () => {
    await signInAs("ines@example.com");
    expect(await setupOf(await put({ checklist: "shown" }))).toEqual(NO_SETUP);
  });

  it("changes the step's answer when it is answered again", async () => {
    await signInAs("ines@example.com");
    await put({ step: "skipped" });
    const saved = await setupOf(await put({ step: "saved" }));
    expect(saved).toMatchObject({ stepOutcome: "saved", stepAt: expect.any(Number) });
    expect(await setupOf(await GET())).toEqual(saved);
  });

  it("takes all three changes in one request and keeps when the defaults ran", async () => {
    const user = await signInAs("ines@example.com");
    const guessed = await saveSetupDefaults(user.id, { place: PLACE });
    if (guessed.status !== "saved") throw new Error("expected the guess to save");
    const setup = await setupOf(
      await put({ step: "saved", checklist: "hidden", guess: "confirmed" }),
    );
    expect(setup).toEqual({
      stepAt: expect.any(Number),
      stepOutcome: "saved",
      checklistHiddenAt: expect.any(Number),
      defaultsAt: guessed.setup.defaultsAt,
      lookingForAt: null,
      guess: null,
    });
  });
});
