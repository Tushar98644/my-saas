import http from "node:http";
import https from "node:https";
import { createBrotliDecompress } from "node:zlib";

// Not fetch: Next patches it, so each file read would be an ISR write or make a page dynamic.

export type HttpReply = { status: number; headers: http.IncomingHttpHeaders; body: Buffer };
export type HttpInit = {
  method?: string;
  headers?: Record<string, string>;
  body?: Uint8Array;
  timeoutMs?: number;
  unbrotli?: boolean;
};

const newLines = () => ({
  "http:": new http.Agent({ keepAlive: true, maxSockets: 64 }),
  "https:": new https.Agent({ keepAlive: true, maxSockets: 64 }),
});
let lines = newLines();
let usedAt = 0;

// A network may drop an idle line without telling either end, and a question on it hangs.
const QUIET_MS = 60_000;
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

// A read that timed out is asked again only by a run on GitHub: on the site nobody waits twice.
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
