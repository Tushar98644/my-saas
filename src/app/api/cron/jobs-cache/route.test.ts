import { beforeEach, expect, it, vi } from "vitest";
import { resetEnvForTests } from "@/lib/env";
import { POST } from "./route";

const cache = vi.hoisted(() => ({
  revalidateTag: vi.fn(),
  tags: {} as Record<string, string[]>,
}));
vi.mock("next/cache", () => ({
  revalidateTag: cache.revalidateTag,
  unstable_cache: (load: unknown, [name]: string[], { tags }: { tags: string[] }) => {
    cache.tags[name!] = tags;
    return load;
  },
}));

beforeEach(() => {
  vi.stubEnv("CRON_SECRET", "cron-secret-for-tests-0123456789");
  resetEnvForTests();
  cache.revalidateTag.mockClear();
});

const drop = (path: string) =>
  POST(
    new Request(`http://localhost${path}`, {
      method: "POST",
      headers: { authorization: "Bearer cron-secret-for-tests-0123456789" },
    }),
  );

it("marks every page old after a job run, and only the board's pages for new logos", async () => {
  expect((await drop("/api/cron/jobs-cache")).status).toBe(200);
  expect((await drop("/api/cron/jobs-cache?only=logos")).status).toBe(200);
  expect(cache.revalidateTag.mock.calls.map(([tag]) => tag)).toEqual(["jobs", "logos"]);

  await import("@/features/board/lib/first-jobs");
  expect(cache.tags).toMatchObject({
    "board.first_jobs": ["jobs", "logos"],
    "board.first_companies": ["jobs", "logos"],
    "board.first_places": ["jobs", "logos"],
    "board.first_open_salaries": ["jobs"],
    "startup-slice": ["jobs"],
    "hiring-report": ["jobs"],
  });
});
