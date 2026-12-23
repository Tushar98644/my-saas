import http from "node:http";
import https from "node:https";
import { createBrotliDecompress } from "node:zlib";

// Plain node:http(s) with kept-alive sockets, not fetch: Next patches fetch (its data cache would keep every file
// read as an ISR write, and a no-store read would make a static page dynamic), and these reads are cached in memory
// by their callers instead.

export type HttpReply = { status: number; headers: http.IncomingHttpHeaders; body: Buffer };
export type HttpInit = {
  method?: string;
  headers?: Record<string, string>;
  body?: Uint8Array;
  timeoutMs?: number;
  // A Brotli file: its body is opened while it still arrives, so a large one costs the longer of the two, not both.
  unbrotli?: boolean;
};

const newLines = () => ({
  "http:": new http.Agent({ keepAlive: true, maxSockets: 64 }),
  "https:": new https.Agent({ keepAlive: true, maxSockets: 64 }),
});
let lines = newLines();
let usedAt = 0;

// A network may drop a line nobody used for a few minutes without telling either end, and a question sent down it is
// never answered (2026-12-22: the daily run asked again after five minutes of working things out). After a quiet
// minute the next question opens a new one.
const QUIET_MS = 60_000;
// After a dropped connection the others are as old: the next question opens new ones.
export const dropLines = () => void (lines = newLines());
function lineFor(protocol: "http:" | "https:"): http.Agent {
  const now = Date.now();
  if (now - usedAt > QUIET_MS) dropLines();
  usedAt = now;
  return lines[protocol];
}

export function httpRequest(url: string | URL, init: HttpInit = {}): Promise<HttpReply> {
  const target = typeof url === "string" ? new URL(url) : url;
  const lib = target.protocol === "http:" ? http : https;
  const agent = lineFor(target.protocol === "http:" ? "http:" : "https:");
  return new Promise((resolve, reject) => {
    const req = lib.request(
      target,
      {
        method: init.method ?? "GET",
        headers: {
          ...init.headers,
          ...(init.body ? { "content-length": String(init.body.byteLength) } : {}),
        },
        agent,
        timeout: init.timeoutMs ?? 20_000,
      },
      (res) => {
        const chunks: Buffer[] = [];
        const open = init.unbrotli === true && res.statusCode === 200;
        const body = open ? res.pipe(createBrotliDecompress({ chunkSize: 1024 ** 2 })) : res;
        if (open) body.on("error", reject);
        body.on("data", (chunk: Buffer) => chunks.push(chunk));
        body.on("end", () =>
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            body: Buffer.concat(chunks),
          }),
        );
        res.on("error", reject);
      },
    );
    req.on("timeout", () => req.destroy(new Error(`Timed out: ${target.host}${target.pathname}`)));
    req.on("error", reject);
    if (init.body) req.write(init.body);
    req.end();
  });
}

const READ_TRIES = 3;

// A read that asks again when the answer is "busy" (429, 5xx) or the connection drops: one such moment must not fail
// a page or stop a run. A read that timed out is asked again only by a run on GitHub, on a new line, as one such read
// stopped the ready answers twice on 2026-12-22; on the site nobody waits twice.
export async function httpRead(url: string | URL, init: HttpInit = {}): Promise<HttpReply> {
  for (let attempt = 1; ; attempt++) {
    try {
      const reply = await httpRequest(url, init);
      if (attempt >= READ_TRIES || (reply.status < 500 && reply.status !== 429)) return reply;
    } catch (error) {
      const late = String(error).includes("Timed out");
      if (attempt >= READ_TRIES || (late && process.env.GITHUB_ACTIONS !== "true")) throw error;
      dropLines();
    }
    await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
  }
}
