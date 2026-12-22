import { promises as dns } from "node:dns";
import { isIP } from "node:net";
import { isPublicAddress } from "@/features/jobs/lib/posting/address";
import { JobReadError } from "@/features/jobs/lib/posting/errors";
import { sendPinned, type ResolvedAddress } from "@/features/jobs/lib/posting/transport";
import { toFetchableUrl } from "@/features/jobs/lib/posting/url";
import { robotsAllows } from "@/features/jobs/lib/read/robots";

// Reads public pages politely, for the company refresh only (never for a visit): every hop, redirects included, is
// checked against its own host's robots.txt, resolves to public addresses only and waits its turn (one request a
// second per host). Addresses are pinned (jobs/transport.ts), so a second DNS answer can't reach our network.

const AGENT = "CompanyFactsBot";
const USER_AGENT = `${AGENT}/1.0`;
const LIMITS = {
  paceMs: 1_000,
  timeoutMs: 10_000,
  maxBytes: 2 * 1024 * 1024,
  robotsBytes: 512 * 1024,
  redirects: 4,
  // A site asking for a longer wait than this is skipped.
  maxCrawlDelayMs: 10_000,
} as const;

// bytes: the answer as it came, for a picture (its body is then empty).
export type Page = { url: URL; body: string; bytes?: Buffer };
type Reply = {
  status: number;
  location: string | null;
  type: string;
  body: string;
  bytes?: Buffer;
};
// down: the host didn't answer, which says nothing about what it allows.
type Robots = { body: string | null; paceMs: number; down?: boolean };
export type PageRequest = {
  accept?: string;
  post?: { type: string; body: string };
  // Longer than LIMITS.timeoutMs, for a host that works on its answer.
  timeoutMs?: number;
};

// Hosts that answer one request in a few seconds only (ingest.ts HOST_SPACING_MS).
const SLOW_HOSTS: Record<string, number> = { "apply.workable.com": 3_000 };
// Amazon's file store answers 403 for a file that isn't there, so 403 there means "no robots.txt", not a refusal.
const FILE_STORE = /(?:^|\.)s3(?:[.-][a-z0-9-]+)?\.amazonaws\.com$/;

const REDIRECTS = new Set([301, 302, 303, 307, 308]);

async function addressesOf(url: URL): Promise<ResolvedAddress[]> {
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const literal = isIP(host);
  const answers = literal
    ? [{ address: host, family: literal }]
    : await dns.lookup(host, { all: true, verbatim: true }).catch(() => []);
  if (answers.length === 0) throw new JobReadError("unreachable", { detail: "dns" });
  if (answers.some((answer) => !isPublicAddress(answer.address)))
    throw new JobReadError("private_address");
  return answers.map(({ address, family }) => ({ address, family: family === 6 ? 6 : 4 }));
}

function raced<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const stop = () => reject(new JobReadError("timeout"));
    if (signal.aborted) stop();
    signal.addEventListener("abort", stop, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener("abort", stop));
  });
}

async function send(url: URL, maxBytes: number, request: PageRequest = {}): Promise<Reply> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), request.timeoutMs ?? LIMITS.timeoutMs);
  const { signal } = controller;
  try {
    const addresses = await raced(addressesOf(url), signal);
    const res = await raced(
      sendPinned({
        url,
        addresses,
        headers: {
          "user-agent": USER_AGENT,
          accept: request.accept ?? "text/html",
          "accept-language": "en",
          "accept-encoding": "gzip, deflate, br",
          ...(request.post
            ? {
                "content-type": request.post.type,
                "content-length": String(Buffer.byteLength(request.post.body)),
              }
            : {}),
        },
        body: request.post?.body,
        signal,
      }),
      signal,
    );
    const reply = {
      status: res.status,
      location: res.header("location"),
      type: (res.header("content-type") ?? "").split(";")[0]!.trim().toLowerCase(),
    };
    if (res.status !== 200) {
      res.discard();
      return { ...reply, body: "" };
    }
    const chunks: Uint8Array[] = [];
    let size = 0;
    const iterator = res.body[Symbol.asyncIterator]();
    for (;;) {
      const next = await raced(iterator.next(), signal);
      if (next.done) break;
      size += next.value.byteLength;
      if (size > maxBytes) {
        res.discard();
        throw new JobReadError("too_large");
      }
      chunks.push(next.value);
    }
    const bytes = Buffer.concat(chunks);
    return request.accept?.startsWith("image/")
      ? { ...reply, body: "", bytes }
      : { ...reply, body: bytes.toString("utf8") };
  } catch (error) {
    if (error instanceof JobReadError) throw error;
    throw new JobReadError(signal.aborted ? "timeout" : "unreachable");
  } finally {
    clearTimeout(timer);
  }
}

export class PoliteFetcher {
  requests = 0;
  private readonly next = new Map<string, number>();
  private readonly robots = new Map<string, Promise<Robots>>();

  constructor(private readonly paceMs: number = LIMITS.paceMs) {}

  private async turn(host: string, paceMs: number): Promise<void> {
    const now = Date.now();
    const at = Math.max(now, this.next.get(host) ?? 0);
    this.next.set(host, at + Math.max(paceMs, SLOW_HOSTS[host] ?? 0));
    if (at > now) await new Promise((resolve) => setTimeout(resolve, at - now));
    this.requests++;
  }

  // RFC 9309: no file (404 and the like) allows everything; a file we may not or can't read allows nothing.
  private async readRobots(origin: URL): Promise<Robots> {
    const closed: Robots = { body: null, paceMs: this.paceMs };
    let url = toFetchableUrl("/robots.txt", origin);
    try {
      for (let hop = 0; hop <= LIMITS.redirects; hop++) {
        await this.turn(url.host, this.paceMs);
        const reply = await send(url, LIMITS.robotsBytes, { accept: "text/plain" });
        if (REDIRECTS.has(reply.status) && reply.location) {
          url = toFetchableUrl(reply.location, url);
          continue;
        }
        if (reply.status === 200) {
          const delay = Math.max(
            0,
            ...[...reply.body.matchAll(/^\s*crawl-delay\s*:\s*([\d.]+)/gim)].map(
              (m) => Number(m[1]) * 1_000 || 0,
            ),
          );
          if (delay > LIMITS.maxCrawlDelayMs) return closed;
          return { body: reply.body, paceMs: Math.max(this.paceMs, delay) };
        }
        const missing = reply.status === 403 && FILE_STORE.test(url.hostname);
        if (
          missing ||
          (reply.status >= 400 && reply.status < 500 && ![401, 403, 429].includes(reply.status))
        )
          return { body: "", paceMs: this.paceMs };
        return closed;
      }
    } catch {
      return { ...closed, down: true };
    }
    return closed;
  }

  // The page after its redirects, or a JobReadError (blocked, with detail "robots", when robots.txt says no).
  async page(start: string | URL, request: PageRequest = {}): Promise<Page> {
    let url = toFetchableUrl(start);
    for (let hop = 0; hop <= LIMITS.redirects; hop++) {
      const { host } = url;
      if (!this.robots.has(host)) this.robots.set(host, this.readRobots(url));
      const robots = await this.robots.get(host)!;
      if (robots.body === null) {
        // Asked again at the next page: one lost connection had closed Wikidata's mirror for a whole run.
        if (robots.down) this.robots.delete(host);
        throw new JobReadError("blocked", { detail: "robots_unread" });
      }
      if (!robotsAllows(robots.body, AGENT, url.pathname + url.search))
        throw new JobReadError("blocked", { detail: "robots" });
      await this.turn(host, robots.paceMs);
      const reply = await send(url, LIMITS.maxBytes, request);
      if (REDIRECTS.has(reply.status) && reply.location) {
        if (request.post) throw new JobReadError("unreachable", { detail: "post_redirect" });
        url = toFetchableUrl(reply.location, url);
        continue;
      }
      if (reply.status === 404 || reply.status === 410) throw new JobReadError("not_found");
      if (reply.status !== 200)
        throw new JobReadError([401, 403, 429].includes(reply.status) ? "blocked" : "unreachable", {
          detail: `http_${reply.status}`,
        });
      if (!request.accept && !/html/.test(reply.type)) throw new JobReadError("not_a_page");
      return { url, body: reply.body, ...(reply.bytes ? { bytes: reply.bytes } : {}) };
    }
    throw new JobReadError("unreachable", { detail: "too_many_redirects" });
  }
}
