import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NEWEST_ANSWERS, READY_SIZES, READY_URL } from "@/features/board/lib/ready";

// What each address answers; a 404 for the rest of the bucket, and the API always knows.
let bucket: Record<string, unknown>;
let asked: string[];
const files = () => asked.filter((url) => url.startsWith(`${READY_URL}/v/`));
const pointer = (version: string) => ({ version, at: Date.now(), sizes: READY_SIZES });

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.stubEnv("NODE_ENV", "production");
  bucket = { [NEWEST_ANSWERS]: pointer("2026-12-21/1-1") };
  asked = [];
  vi.stubGlobal("fetch", async (url: string) => {
    asked.push(url);
    if (url.startsWith("/api/")) return Response.json({ from: "api" });
    const body = bucket[url.slice(READY_URL.length + 1)];
    return body ? Response.json(body) : new Response(null, { status: 404 });
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("a run whose ready answers are gone", () => {
  it("costs one missing file, not one a click, until the pointer is read anew", async () => {
    const { askBoard, askCompany } = await import("./ask");
    for (const role of ["engineering", "design", "sales"])
      expect(await askBoard("board", `role=${role}`)).toEqual({ from: "api" });
    await askCompany("acme");
    expect(files()).toHaveLength(1);

    bucket[NEWEST_ANSWERS] = pointer("2026-12-23/3-1");
    vi.setSystemTime(Date.now() + 6 * 60_000);
    await askBoard("board", "role=design");
    expect(files()).toHaveLength(2);
    expect(files()[1]).toContain("/v/2026-12-23/3-1/answers/board/");
  });

  it("is not told by a question nobody answered ahead, which a whole run lacks too", async () => {
    const { askBoard } = await import("./ask");
    await askBoard("places", "role=design");
    await askBoard("companies", "size=1");
    await askBoard("board", "role=design");
    expect(files()).toHaveLength(3);
  });
});
