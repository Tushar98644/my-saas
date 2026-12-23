import { beforeEach, expect, it, vi } from "vitest";
import { cookieJar, resetDb, setPlan, signInAs } from "@/features/auth/lib/test-helpers";
import { GET } from "./route";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);
vi.mock("@/features/companies/lib/facts/read", () => ({
  companyDetails: async () => ({
    about: null,
    founders: [
      { name: "Grace Hopper", role: "Co-founder", profile: "https://www.wikidata.org/wiki/Q11641" },
    ],
  }),
}));

const read = async () => {
  const res = await GET(new Request("http://localhost:3000/api/board/companies/acme/founders"), {
    params: Promise.resolve({ slug: "acme" }),
  });
  expect(res.headers.get("cache-control")).toContain("no-store");
  return res.text();
};

beforeEach(async () => {
  await resetDb();
  cookieJar.clear();
});

it("names a company's founders to Pro alone; anyone else gets only how many", async () => {
  const locked = JSON.stringify({ ok: true, founders: { locked: true, count: 1 } });
  expect(await read()).toBe(locked);
  const user = await signInAs("ada@example.com");
  expect(await read()).toBe(locked);
  await setPlan(user, "pro");
  expect(await read()).toContain("Grace Hopper");
});
