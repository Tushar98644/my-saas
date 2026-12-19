import http from "node:http";
import https from "node:https";

// Plain node:http(s) with kept-alive sockets, not fetch: Next patches fetch (its data cache would keep every file
// read as an ISR write, and a no-store read would make a static page dynamic), and these reads are cached in memory
// by their callers instead.

export type HttpReply = { status: number; headers: http.IncomingHttpHeaders; body: Buffer };
export type HttpInit = {
  method?: string;
  headers?: Record<string, string>;
  body?: Uint8Array;
  timeoutMs?: number;
};

const agents = {
  "http:": new http.Agent({ keepAlive: true, maxSockets: 64 }),
  "https:": new https.Agent({ keepAlive: true, maxSockets: 64 }),
};

export function httpRequest(url: string | URL, init: HttpInit = {}): Promise<HttpReply> {
  const target = typeof url === "string" ? new URL(url) : url;
  const lib = target.protocol === "http:" ? http : https;
  const agent = agents[target.protocol === "http:" ? "http:" : "https:"];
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
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () =>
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
