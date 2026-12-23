// @vitest-environment node
import http from "node:http";
import type { AddressInfo } from "node:net";
import { brotliCompressSync } from "node:zlib";
import { afterEach, describe, expect, it, vi } from "vitest";
import { R2Client } from "./client";
import { httpRead } from "./http";

let server: http.Server | null = null;
afterEach(() => void server?.close());

// Answers with these in turn (0 drops the connection), and counts the questions.
async function answering(statuses: number[]) {
  const asked = { times: 0 };
  server = http.createServer((req, res) => {
    const status = statuses[Math.min(asked.times++, statuses.length - 1)]!;
    if (status === 0) return void req.socket.destroy();
    res.writeHead(status).end(String(status));
  });
  await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
  return { asked, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/file` };
}

describe("httpRead", () => {
  it("asks again when the store is busy or the connection drops", async () => {
    const { url, asked } = await answering([503, 0, 200]);
    expect((await httpRead(url)).status).toBe(200);
    expect(asked.times).toBe(3);
  });
  it("goes for a write too, which a closed connection must not end", async () => {
    const { url, asked } = await answering([0, 503, 200]);
    const client = new R2Client({
      endpoint: new URL(url).origin,
      accessKeyId: "test",
      secretAccessKey: "test",
    });
    await client.put("bucket", "answers.json", Buffer.from("{}"));
    expect(asked.times).toBe(3);
  });
  it("opens a Brotli file as it arrives, and never gives one that was cut off", async () => {
    const whole = Buffer.from("a job ".repeat(300_000));
    const packed = brotliCompressSync(whole);
    let cut = true;
    server = http.createServer((_req, res) => {
      res.writeHead(200, { "content-length": packed.byteLength });
      if (!cut) return void res.end(packed);
      cut = false;
      res.write(packed.subarray(0, 20), () => res.destroy());
    });
    await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/scan.br`;
    expect((await httpRead(url, { unbrotli: true })).body.equals(whole)).toBe(true);
    expect((await httpRead(url)).body.equals(packed)).toBe(true);
  });
  it("opens a new line after a quiet minute, as the old one may be dead", async () => {
    // Answers once a line, then never again, as a line the network dropped.
    const answered = new WeakSet<object>();
    server = http.createServer((req, res) => {
      if (answered.has(req.socket)) return;
      answered.add(req.socket);
      res.end("a job");
    });
    await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/file`;
    await httpRead(url);
    vi.stubEnv("GITHUB_ACTIONS", "");
    await expect(httpRead(url, { timeoutMs: 100 })).rejects.toThrow("Timed out");
    await httpRead(url);
    // A daily run asks again on a new line by itself.
    vi.stubEnv("GITHUB_ACTIONS", "true");
    expect(String((await httpRead(url, { timeoutMs: 100 })).body)).toBe("a job");
    vi.unstubAllEnvs();
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 120_000 });
    expect(String((await httpRead(url, { timeoutMs: 100 })).body)).toBe("a job");
    vi.useRealTimers();
    server.closeAllConnections();
  });
  it("gives the last answer after three tries, and a missing file at once", async () => {
    const busy = await answering([503]);
    expect((await httpRead(busy.url)).status).toBe(503);
    expect(busy.asked.times).toBe(3);
    server!.close();
    const missing = await answering([404]);
    expect((await httpRead(missing.url)).status).toBe(404);
    expect(missing.asked.times).toBe(1);
  });
});
