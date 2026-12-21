import { afterEach, describe, expect, it, vi } from "vitest";
import { readShownPost } from "./read-post";

const answer = (body: unknown, status = 200) =>
  vi.fn<typeof fetch>(async () => Response.json(body, { status }));

afterEach(() => vi.unstubAllGlobals());

describe("readShownPost", () => {
  it("gives a signed-out visitor the public first lines only", async () => {
    const fetched = answer({ ok: true, text: "First lines…", cut: true });
    vi.stubGlobal("fetch", fetched);
    expect(await readShownPost("a b", false)).toMatchObject({ text: "First lines…", cut: true });
    expect(fetched.mock.calls.map(([url]) => url)).toEqual(["/api/board/a%20b/post"]);
  });

  it("gives any signed-in account the whole description", async () => {
    const fetched = answer({
      ok: true,
      job: { url: "https://acme.example/1" },
      text: " The whole post.\n",
      posting: null,
    });
    vi.stubGlobal("fetch", fetched);
    expect(await readShownPost("a", true)).toEqual({
      text: "The whole post.",
      cut: false,
      url: "https://acme.example/1",
    });
    expect(String(fetched.mock.calls[0]?.[0])).toContain("/api/jobs/a");
  });

  it("stops the request when its reader leaves", async () => {
    const fetched = answer({ ok: true, job: {}, text: "", cut: true });
    vi.stubGlobal("fetch", fetched);
    const { signal } = new AbortController();
    await readShownPost("a", false, signal);
    await readShownPost("a", true, signal);
    expect(fetched.mock.calls.map(([, init]) => init?.signal)).toEqual([signal, signal]);
  });

  it("says so when the description could not be read", async () => {
    vi.stubGlobal("fetch", answer({ ok: false }, 500));
    await expect(readShownPost("a", false)).rejects.toThrow("post 500");
  });
});
