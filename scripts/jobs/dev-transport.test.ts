import { afterEach, expect, it, vi } from "vitest";

afterEach(() => vi.unstubAllGlobals());

it("ends a request at its limit though fetch goes on waiting for a connection", async () => {
  const file = new URL("./dev-transport.mjs", import.meta.url).href;
  const { sendPinned } = await import(/* @vite-ignore */ file);
  vi.stubGlobal("fetch", () => new Promise(() => {}));
  const signal = AbortSignal.timeout(20);
  const sent = sendPinned({ url: new URL("https://jobs.example.com/"), headers: {}, signal });
  await expect(sent).rejects.toThrow("timeout");
});
