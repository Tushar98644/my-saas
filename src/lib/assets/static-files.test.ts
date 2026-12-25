import { createHash } from "node:crypto";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { brotliCompressSync, brotliDecompressSync, constants } from "node:zlib";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  builtFiles,
  checkStaticFiles,
  DEPLOYS_PREFIX,
  pruneStaticFiles,
  STATIC_PREFIX,
  uploadStaticFiles,
  type StaticStore,
} from "./static-files";
import { LEAN_ASSET_PREFIX } from "@/lean/paths";
import { picture } from "./pictures";
import { PICTURES_PREFIX, picturesOnCdn, picturesUrl, picturesVersion } from "./pictures-version";
import { R2Client } from "@/lib/r2/client";
import { staticFilesUrl } from "./static-files-url";

const DAY = 24 * 60 * 60 * 1_000;
const NOW = Date.parse("2026-12-21T12:00:00Z");
let dir: string;
let held: Map<string, { bytes: Buffer; type?: string; cache?: string }>;
let puts: string[];

const store: StaticStore = {
  list: async (prefix) =>
    [...held]
      .filter(([key]) => key.startsWith(prefix))
      .map(([key, { bytes }]) => ({
        key,
        size: bytes.length,
        etag: createHash("md5").update(bytes).digest("hex"),
      })),
  get: async (key) => held.get(key)?.bytes ?? null,
  put: async (key, bytes, meta) => {
    puts.push(key);
    held.set(key, { bytes: Buffer.from(bytes), ...meta });
  },
  delete: async (key) => void held.delete(key),
};

async function build(files: Record<string, string>) {
  await rm(dir, { recursive: true, force: true });
  for (const [name, text] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(dir, name)), { recursive: true });
    await writeFile(path.join(dir, name), text);
  }
}
const kept = (prefix: string) => [...held.keys()].filter((key) => key.startsWith(prefix)).sort();

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "static-files-"));
  held = new Map();
  puts = [];
});
afterEach(async () => {
  vi.unstubAllGlobals();
  await rm(dir, { recursive: true, force: true });
});

describe("the address of the static files", () => {
  it("is used in production only, without a slash at its end", () => {
    const url = { STATIC_FILES_URL: "https://data.example/ " };
    expect(staticFilesUrl({ ...url, VERCEL_ENV: "production" })).toBe("https://data.example");
    expect(staticFilesUrl({ ...url, VERCEL_ENV: "preview" })).toBeUndefined();
    expect(staticFilesUrl(url)).toBeUndefined();
    expect(staticFilesUrl({ VERCEL_ENV: "production", STATIC_FILES_URL: " " })).toBeUndefined();
  });
});

describe("uploading a build's static files", () => {
  it("writes them for good under /_next/static, without source maps", async () => {
    await build({
      "chunks/a.js": "a",
      "chunks/a.js.map": "{}",
      "chunks/b.css": "b",
      "media/f.woff2": "f",
    });
    const stats = await uploadStaticFiles(await builtFiles(dir, STATIC_PREFIX), store, NOW);
    expect(stats).toMatchObject({ uploaded: 3 });
    expect(kept(STATIC_PREFIX)).toEqual(stats.files);
    expect(held.get("_next/static/chunks/a.js")).toMatchObject({
      type: "text/javascript; charset=utf-8",
      cache: "public, max-age=31536000, immutable, no-transform",
      encoding: "br",
    });
    expect(held.get("_next/static/media/f.woff2")).toMatchObject({
      type: "font/woff2",
      cache: "public, max-age=31536000, immutable",
    });
  });

  it("writes only what the bucket lacks, after its own list of files", async () => {
    await build({ "a.js": "a", "b.js": "b" });
    await uploadStaticFiles(await builtFiles(dir, STATIC_PREFIX), store, NOW);
    puts = [];
    await build({ "a.js": "a", "c.js": "c" });
    expect(
      (await uploadStaticFiles(await builtFiles(dir, STATIC_PREFIX), store, NOW + DAY)).uploaded,
    ).toBe(1);
    expect(puts).toEqual([`${DEPLOYS_PREFIX}2026-12-22T12:00:00.000Z.json`, "_next/static/c.js"]);
    expect(held.has("_next/static/b.js")).toBe(true);
  });

  it("knows a file packed by another version, whether storage hands it back packed or not", async () => {
    await build({ "a.js": "one" });
    const files = await builtFiles(dir, STATIC_PREFIX);
    for (const bytes of [
      brotliCompressSync("one", { params: { [constants.BROTLI_PARAM_QUALITY]: 1 } }),
      Buffer.from("one"),
    ]) {
      held.set("_next/static/a.js", { bytes });
      const other: StaticStore = {
        ...store,
        list: async (prefix) =>
          (await store.list(prefix)).map((item) => ({ ...item, etag: "another" })),
      };
      expect((await uploadStaticFiles(files, other, NOW)).uploaded).toBe(0);
    }
  });

  it("never writes over a file that holds something else", async () => {
    await build({ "a.js": "one" });
    await uploadStaticFiles(await builtFiles(dir, STATIC_PREFIX), store, NOW);
    await build({ "a.js": "two" });
    await expect(
      uploadStaticFiles(await builtFiles(dir, STATIC_PREFIX), store, NOW + DAY),
    ).rejects.toThrow("other contents");
    expect(brotliDecompressSync(held.get("_next/static/a.js")!.bytes).toString()).toBe("one");
  });

  it("takes pictures and the search pages' files too, and keeps what a stored page may name", async () => {
    const pictures = async (version: string) => [
      ...(await builtFiles(path.join(dir, "js"), STATIC_PREFIX)),
      ...(await builtFiles(path.join(dir, "art"), `${PICTURES_PREFIX}${version}/board/`)),
      ...(await builtFiles(path.join(dir, "lean"), LEAN_ASSET_PREFIX)),
    ];
    await build({
      "js/a.js": "a",
      "art/map.webp": "one",
      "lean/s.1.css": "s",
      "lean/t.1.woff2": "f",
    });
    await uploadStaticFiles(await pictures("v1"), store, NOW - 90 * DAY);
    expect(held.get(`${PICTURES_PREFIX}v1/board/map.webp`)?.type).toBe("image/webp");
    expect(held.has("_next/lean/s.1.css")).toBe(true);
    await build({ "js/a.js": "a", "art/map.webp": "two" });
    await mkdir(path.join(dir, "lean"));
    for (let day = 10; day > 0; day--)
      await uploadStaticFiles(await pictures("v2"), store, NOW - day * DAY);
    expect(await pruneStaticFiles(store, NOW)).toBe(1);
    expect(kept(PICTURES_PREFIX)).toEqual(
      ["v1", "v2"].map((version) => `${PICTURES_PREFIX}${version}/board/map.webp`),
    );
    expect(kept(LEAN_ASSET_PREFIX)).toEqual(["_next/lean/t.1.woff2"]);
  });

  it("refuses a folder with no build in it", async () => {
    await build({ "x.css": "x" });
    await expect(
      uploadStaticFiles(await builtFiles(dir, STATIC_PREFIX), store, NOW),
    ).rejects.toThrow("No built scripts");
    expect(puts).toEqual([]);
  });
});

describe("the bucket's own list", () => {
  it("gives each file's MD5 as R2 writes it", async () => {
    const xml =
      "<IsTruncated>false</IsTruncated><Contents><Key>_next/static/a.js</Key><ETag>&quot;0cc1&quot;</ETag><Size>3</Size></Contents>";
    const server = createServer((_, res) => res.end(xml));
    await new Promise<void>((ready) => server.listen(0, "127.0.0.1", ready));
    try {
      const { port } = server.address() as AddressInfo;
      const endpoint = `http://127.0.0.1:${port}`;
      const client = new R2Client({ endpoint, accessKeyId: "a", secretAccessKey: "b" });
      expect(await client.list("jobs", STATIC_PREFIX)).toEqual([
        { key: "_next/static/a.js", size: 3, etag: "0cc1" },
      ]);
    } finally {
      server.close();
    }
  });
});

describe("cleaning up", () => {
  const deploys = async (days: number[]) => {
    for (const [i, day] of days.entries()) {
      await build({ "shared.js": "s", [`only-${i}.js`]: String(i) });
      await uploadStaticFiles(await builtFiles(dir, STATIC_PREFIX), store, NOW - day * DAY);
    }
  };

  it("deletes files only old deploys used", async () => {
    await deploys([90, 70, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]);
    expect(await pruneStaticFiles(store, NOW)).toBe(2);
    expect(kept(STATIC_PREFIX)).toHaveLength(11);
    expect(held.has("_next/static/shared.js")).toBe(true);
    expect(held.has("_next/static/only-1.js")).toBe(false);
    expect(kept(DEPLOYS_PREFIX)).toHaveLength(10);
  });

  it("keeps the last ten deploys however old they are", async () => {
    await deploys([200, 190, 180]);
    expect(await pruneStaticFiles(store, NOW)).toBe(0);
    expect(kept(STATIC_PREFIX)).toHaveLength(4);
  });

  it("deletes nothing when a deploy's list can't be read", async () => {
    await deploys([90, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]);
    const before = held.size;
    await expect(pruneStaticFiles({ ...store, get: async () => null }, NOW)).rejects.toThrow();
    expect(held.size).toBe(before);
  });
});

describe("checking what the CDN serves", () => {
  const files = ["_next/static/a.js"];
  const answer = (init: ResponseInit) =>
    vi.stubGlobal("fetch", async () => new Response("a", init));
  const type = "text/javascript; charset=utf-8";
  const site = "https://www.example.com";

  it("passes a file our pages may load", async () => {
    answer({ headers: { "content-type": type, "access-control-allow-origin": site } });
    await expect(checkStaticFiles("https://data.example", files, site)).resolves.toBeUndefined();
  });

  it("fails one that is missing, closed to us or of the wrong type", async () => {
    answer({ status: 404 });
    await expect(checkStaticFiles("https://data.example", files, site)).rejects.toThrow("404");
    answer({ headers: { "content-type": type } });
    await expect(checkStaticFiles("https://data.example", files, site)).rejects.toThrow("no other");
    answer({ headers: { "content-type": "text/plain", "access-control-allow-origin": "*" } });
    await expect(checkStaticFiles("https://data.example", files, site)).rejects.toThrow(
      "served as",
    );
  });

  // Cloudflare keeps one answer for everyone: a crawler's may let no page read the file.
  it("fails when the CDN hands browsers the answer it kept for a crawler", async () => {
    const cache = new Map<string, Record<string, string>>();
    vi.stubGlobal("fetch", async (url: string, init: { headers: Record<string, string> }) => {
      const origin = init.headers.Origin;
      const fresh: Record<string, string> = { "content-type": type };
      if (origin) fresh["access-control-allow-origin"] = origin;
      if (!cache.has(url)) cache.set(url, fresh);
      return new Response("a", { headers: cache.get(url)! });
    });
    await expect(checkStaticFiles("https://data.example", files, site)).rejects.toThrow("no other");
  });
});

describe("a picture's address", () => {
  const live = { VERCEL_ENV: "production", STATIC_FILES_URL: "https://data.example" };
  afterEach(() => vi.unstubAllEnvs());

  it("is the site's own, but in production the CDN's, under a new folder when any picture changes", async () => {
    expect(picture("/board/map.webp")).toBe("/board/map.webp");
    await build({ "board/map.webp": "one", "brand/mark.svg": "m", "formats/a.webp": "f" });
    expect(picturesUrl({}, dir)).toBe("");
    const before = picturesVersion(dir);
    vi.stubEnv("PICTURES_URL", picturesUrl(live, dir));
    expect(picture("/board/map.webp")).toBe(
      `https://data.example/_next/pictures/${before}/board/map.webp`,
    );
    await writeFile(path.join(dir, "board/map.webp"), "two");
    expect(picturesVersion(dir)).not.toBe(before);
  });

  it("is the CDN's on a page printed on GitHub too, once the run knows the CDN", async () => {
    await build({ "board/map.webp": "one", "brand/mark.svg": "m", "formats/a.webp": "f" });
    vi.stubEnv("PICTURES_URL", undefined);
    vi.stubEnv("STATIC_FILES_URL", undefined);
    picturesOnCdn(dir);
    expect(picture("/board/map.webp")).toBe("/board/map.webp");
    vi.stubEnv("STATIC_FILES_URL", live.STATIC_FILES_URL);
    picturesOnCdn(dir);
    expect(picture("/board/map.webp")).toBe(
      `https://data.example/_next/pictures/${picturesVersion(dir)}/board/map.webp`,
    );
  });
});
