import { beforeEach, describe, expect, it, vi } from "vitest";
import { countStatements } from "@/db/testing";
import { currentUserIdHint } from "@/features/auth/lib/session";
import { cookieJar, resetDb, signInAs } from "@/features/auth/lib/test-helpers";
import { publicJobId } from "@/features/jobs/lib/store/codes";
import { POST as activity } from "./activity/route";
import { POST as createApplication } from "./applications/route";
import { GET as thread } from "./applications/[id]/route";
import { GET as fit } from "./board/fit/route";
import { GET as me } from "./me/route";
import { POST as start } from "./start/route";

// What each question a page asks costs the database. A page may cost 3 statements at most (docs/architecture.md), and
// e2e/requests.spec.ts counts how many of these questions it asks. The matches and job facts that come with POST
// /api/start are counted from the job files, as in production, in src/app/api/jobs/from-files.test.ts: one more
// statement for the matches, none for the facts.

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);
vi.mock("@/lib/analytics/config", () => ({ posthogKey: () => "phc_test" }));
vi.mock("@/lib/analytics/server", () => ({ captureServerEvent: vi.fn(), captureBatch: vi.fn() }));

const PERSON = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/143.0.0.0 Safari/537.36";
const url = (path: string) => `http://localhost:3000${path}`;
const post = (path: string, body: object) =>
  new Request(url(path), {
    method: "POST",
    headers: { "content-type": "application/json", "user-agent": PERSON },
    body: JSON.stringify(body),
  });
const view = (more: object = {}) =>
  post("/api/activity", {
    visitor: "019b0000-0000-7000-8000-000000000001",
    linked: true,
    session: "019b0000-0000-7000-8000-000000000002",
    items: [{ type: "view", route: "/dashboard/jobs", device: "Desktop", ...more }],
  });

let application = "";
beforeEach(async () => {
  await resetDb();
  cookieJar.clear();
  await signInAs("ada@example.com");
  const made = await createApplication(
    post("/api/applications", {
      company: "Stripe",
      role: "Designer",
      status: "applied",
      appliedAt: Date.now(),
    }),
  );
  application = (await made.json()).application.id;
});

describe("one statement for each question a page asks", () => {
  it.each<[string, () => Promise<Response>]>([
    ["POST /api/start", () => start(post("/api/start", { path: "/dashboard" }))],
    [
      "POST /api/start on Jobs, whose matches are still fresh in the browser",
      () =>
        start(
          post("/api/start", { path: "/dashboard/jobs", later: { jobs: false, facts: false } }),
        ),
    ],
    [
      "POST /api/start on an application's page, with the application",
      () => start(post("/api/start", { path: `/dashboard/applications/${application}` })),
    ],
    [
      "GET /api/applications/<id>",
      () => thread(new Request(url("/")), { params: Promise.resolve({ id: application }) }),
    ],
    ["GET /api/me", () => me()],
    [
      "GET /api/board/fit, with who is looking",
      () => fit(new Request(url(`/api/board/fit?ids=${publicJobId(1)}&tz=UTC&me=1`))),
    ],
  ])("%s", async (_name, ask) => {
    const [answer, statements] = await countStatements(ask);
    expect(answer.status).toBe(200);
    expect(statements).toBe(1);
  });

  it("carries the opened application in POST /api/start", async () => {
    const path = `/dashboard/applications/${application}`;
    const { seeds } = await (await start(post("/api/start", { path }))).json();
    const params = Promise.resolve({ id: application });
    expect(seeds.applicationThread).toEqual(
      await (await thread(new Request(url("/")), { params })).json(),
    );
  });
});

describe("POST /api/activity", () => {
  it("marks the day with the first app page of it, and otherwise only looks who is here", async () => {
    // The tests' sign-in is a row; in production the session names the person itself, so a later page asks nothing.
    const [, session] = await countStatements(() => currentUserIdHint());
    const [, first] = await countStatements(() => activity(view({ timeZone: "Asia/Tokyo" })));
    const [, later] = await countStatements(() => activity(view()));
    expect([first - session, later - session]).toEqual([1, 0]);
  });
});
