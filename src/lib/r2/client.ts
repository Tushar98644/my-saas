import { R2Budget, USAGE_PREFIX } from "./budget";
import { dropLines, httpRead, httpRequest } from "./http";
import { EMPTY_HASH, sha256Hex, signRequest, uriEncode, type Credentials } from "./sigv4";

// A small S3 client for Cloudflare R2 (docs/job-files.md): get, put, delete and list, signed with SigV4.

export type R2Config = Credentials & {
  // https://<account>.r2.cloudflarestorage.com, or a fake S3 in tests.
  endpoint: string;
  region?: string;
};

// etag: the MD5 of what a file holds, as R2 has it for one written in a single put.
export type R2Object = { key: string; size: number; etag?: string };

export class R2Error extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "R2Error";
  }
}

export const r2Endpoint = (accountId: string) => `https://${accountId}.r2.cloudflarestorage.com`;

const KEYS = { write: "R2", read: "R2_READ", static: "R2_STATIC" } as const;

// The writer's keys (GitHub Actions), the read-only ones (Vercel) or the build's (Vercel, the public bucket only), from
// the environment; null when unset.
export function r2ConfigFromEnv(kind: keyof typeof KEYS): R2Config | null {
  const env = process.env;
  const accountId = env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = env[`${KEYS[kind]}_ACCESS_KEY_ID`]?.trim();
  const secretAccessKey = env[`${KEYS[kind]}_SECRET_ACCESS_KEY`]?.trim();
  const endpoint = env.R2_ENDPOINT?.trim() || (accountId ? r2Endpoint(accountId) : "");
  if (!endpoint || !accessKeyId || !secretAccessKey) return null;
  return { endpoint, accessKeyId, secretAccessKey };
}

export class R2Client {
  // Notes of every writer's writes, in the private bucket (budget.ts); null writes uncounted (tests).
  readonly budget: R2Budget | null;

  constructor(
    private readonly config: R2Config,
    { usageBucket = null }: { usageBucket?: string | null } = {},
  ) {
    const writer = `${process.env.GITHUB_RUN_ID ?? "local"}.${crypto.randomUUID().slice(0, 8)}`;
    this.budget = usageBucket
      ? new R2Budget(
          {
            keys: async () => (await this.list(usageBucket, USAGE_PREFIX)).map(({ key }) => key),
            note: (key) => this.upload(usageBucket, key, new Uint8Array(), {}),
            drop: (key) => this.delete(usageBucket, key),
          },
          writer,
        )
      : null;
  }

  private url(bucket: string, key = "", query: Record<string, string> = {}): URL {
    const path = key
      .split("/")
      .map((part) => uriEncode(part))
      .join("/");
    const url = new URL(
      `${this.config.endpoint.replace(/\/$/, "")}/${bucket}${key ? `/${path}` : ""}`,
    );
    for (const [name, value] of Object.entries(query)) url.searchParams.set(name, value);
    return url;
  }

  private async send(
    method: string,
    url: URL,
    body?: Uint8Array,
    headers: Record<string, string> = {},
    unbrotli = false,
  ) {
    const signed = signRequest(
      {
        method,
        url,
        headers,
        payloadHash: body ? sha256Hex(body) : EMPTY_HASH,
        region: this.config.region ?? "auto",
        at: new Date(),
      },
      this.config,
    );
    // A large body (the job database's state, scripts/db/job-db.ts) may take R2 longer than the default to take in.
    const timeoutMs = body && body.byteLength > 8 * 1024 ** 2 ? 300_000 : undefined;
    const ask = method === "GET" ? httpRead : httpRequest;
    return ask(url, { method, headers: signed, body, timeoutMs, unbrotli });
  }

  // The object's bytes, or null when there is none. Asked for a part, the answer may still be the whole. unbrotli: a
  // Brotli file, opened while it arrives.
  async get(
    bucket: string,
    key: string,
    { part, unbrotli }: { part?: { from: number; length: number }; unbrotli?: boolean } = {},
  ): Promise<Buffer | null> {
    const headers: Record<string, string> = part
      ? { range: `bytes=${part.from}-${part.from + part.length - 1}` }
      : {};
    const reply = await this.send("GET", this.url(bucket, key), undefined, headers, unbrotli);
    if (reply.status === 404) return null;
    if (reply.status !== 200 && !(part && reply.status === 206))
      throw new R2Error(`R2 GET ${key}: ${reply.status}`, reply.status);
    return reply.body;
  }

  async put(
    bucket: string,
    key: string,
    body: Uint8Array,
    // essential: written even past the month's budget (the job database's own save).
    meta: { type?: string; cache?: string; encoding?: string; essential?: boolean } = {},
  ): Promise<void> {
    await this.budget?.spend(meta.essential);
    return this.upload(bucket, key, body, meta);
  }

  private async upload(
    bucket: string,
    key: string,
    body: Uint8Array,
    meta: { type?: string; cache?: string; encoding?: string },
  ): Promise<void> {
    const headers: Record<string, string> = {
      "content-type": meta.type ?? "application/octet-stream",
    };
    if (meta.cache) headers["cache-control"] = meta.cache;
    if (meta.encoding) headers["content-encoding"] = meta.encoding;
    for (let attempt = 1; ; attempt++) {
      // R2 answers 429/5xx under load, and closes a connection left alone while a run works something out (2026-12-22:
      // that ended the ready answers three days running): a few tries, then give up loudly.
      const reply = await this.send("PUT", this.url(bucket, key), body, headers).catch((error) => {
        if (attempt >= 4) throw error;
        dropLines();
        return null;
      });
      if (reply?.status === 200) return;
      if (reply && (attempt >= 4 || (reply.status < 500 && reply.status !== 429)))
        throw new R2Error(
          `R2 PUT ${key}: ${reply.status} ${reply.body.toString("utf8", 0, 200)}`,
          reply.status,
        );
      await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
    }
  }

  // Deleting a key that isn't there is not an error (S3 answers 204 either way).
  async delete(bucket: string, key: string): Promise<void> {
    const reply = await this.send("DELETE", this.url(bucket, key));
    if (reply.status !== 204 && reply.status !== 200 && reply.status !== 404)
      throw new R2Error(`R2 DELETE ${key}: ${reply.status}`, reply.status);
  }

  // Every object under the prefix with its size.
  async list(bucket: string, prefix = ""): Promise<R2Object[]> {
    const out: R2Object[] = [];
    let token: string | null = null;
    do {
      const query: Record<string, string> = { "list-type": "2", "max-keys": "1000" };
      if (prefix) query.prefix = prefix;
      if (token) query["continuation-token"] = token;
      const reply = await this.send("GET", this.url(bucket, "", query));
      if (reply.status !== 200)
        throw new R2Error(`R2 LIST ${bucket}: ${reply.status}`, reply.status);
      const xml = reply.body.toString("utf8");
      for (const match of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
        const key = /<Key>([\s\S]*?)<\/Key>/.exec(match[1]!)?.[1] ?? "";
        const size = Number(/<Size>(\d+)<\/Size>/.exec(match[1]!)?.[1] ?? 0);
        const etag = /<ETag>([\s\S]*?)<\/ETag>/.exec(match[1]!)?.[1];
        out.push({
          key: unescapeXml(key),
          size,
          ...(etag ? { etag: unescapeXml(etag).replaceAll('"', "") } : {}),
        });
      }
      token = /<IsTruncated>true<\/IsTruncated>/.test(xml)
        ? (/<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/.exec(xml)?.[1] ?? null)
        : null;
      if (token) token = unescapeXml(token);
    } while (token);
    return out;
  }

  async bucketBytes(bucket: string): Promise<number> {
    return (await this.list(bucket)).reduce((sum, item) => sum + item.size, 0);
  }
}

const unescapeXml = (text: string) =>
  text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
