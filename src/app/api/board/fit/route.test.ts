import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET as me } from "@/app/api/me/route";
import { getDb } from "@/db/client";
import { savedJobs } from "@/db/schema";
import { countStatements } from "@/db/testing";
import { boardFounders } from "@/features/board/lib/companies";
import { cookieJar, resetDb, setPlan, signInAs } from "@/features/auth/lib/test-helpers";
import { publicJobId } from "@/features/jobs/lib/store/codes";
import { GET as fit } from "./route";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);
vi.mock("@/features/board/lib/companies", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/board/lib/companies")>()),
  boardFounders: vi.fn(),
}));

const JOB = publicJobId(1);
const ask = (query: string) =>
  fit(new Request(`http://localhost:3000/api/board/fit?ids=${JOB}&tz=UTC${query}`));

beforeEach(async () => {
  await resetDb();
  cookieJar.clear();
});

describe("a job list's one question about the account", () => {
  it("brings who is looking, the fit and the saved jobs from one statement", async () => {
    const user = await signInAs("ada@example.com");
    await setPlan(user, "pro");
    const db = await getDb();
    await db
      .insert(savedJobs)
      .values({ userId: user.id, jobId: JOB, savedAt: Date.now() } as never);

    const { ok, ...mine } = await (await me()).json();
    const [answer, asked] = await countStatements(() => ask("&me=1"));
    const joint = await answer.json();

    expect(ok).toBe(true);
    expect(joint.me).toEqual(mine);
    expect(joint.fit).toMatchObject({ hasResume: false, fits: [], saved: [JOB] });
    expect(asked).toBe(1);
  });

  it("brings the company's founders along on Pro, and only there", async () => {
    vi.mocked(boardFounders).mockResolvedValue({ people: [] } as never);
    const user = await signInAs("ada@example.com");
    const founders = async (slug: string) =>
      (await (await ask(`&me=1&founders=${slug}`)).json()).fit.founders;
    expect(await founders("stripe")).toBeUndefined();
    await setPlan(user, "pro");
    expect(await founders("stripe")).toEqual({ people: [] });
    expect(await founders("../secret")).toBeUndefined();
    expect(vi.mocked(boardFounders).mock.calls).toEqual([["stripe", true]]);
  });

  it("names the saved jobs on Free too, by id alone, and says nothing to nobody", async () => {
    const user = await signInAs("bob@example.com");
    const db = await getDb();
    await db
      .insert(savedJobs)
      .values({ userId: user.id, jobId: JOB, savedAt: Date.now() } as never);
    expect((await (await ask("&me=1")).json()).fit.saved).toEqual([JOB]);
    cookieJar.clear();
    expect((await ask("&me=1")).status).toBe(401);
  });
});
