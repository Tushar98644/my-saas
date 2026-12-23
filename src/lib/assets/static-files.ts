import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { brotliCompressSync, brotliDecompressSync } from "node:zlib";
import { IMMUTABLE } from "@/features/jobs/lib/files/layout";
import type { PutMeta } from "@/features/jobs/lib/files/sink";
import type { R2Object } from "@/lib/r2/client";
import { contentType } from "@/lib/r2/content-type";
import { PICTURES_PREFIX } from "@/lib/assets/pictures-version";
import { DAY_PREFIX } from "@/lean/app/day-pages";
import { LEAN_ASSET_PREFIX } from "@/lean/paths";

// The app's own scripts, styles, fonts (.next/static) and pictures in the public bucket (docs/static-files.md). They were most of
// a page's requests to Vercel, which counts every one, while the bucket's CDN counts none. The build uploads them
// (scripts/site-build/static-files.ts) before Vercel puts the new deployment live, and never overwrites one.

export const STATIC_PREFIX = "_next/static/";
// One list of files per deploy, so files no recent deploy uses can go.
export const DEPLOYS_PREFIX = "_next/deploys/";
// Everything the build uploads, besides those lists.
const PREFIXES = [STATIC_PREFIX, PICTURES_PREFIX, LEAN_ASSET_PREFIX, DAY_PREFIX] as const;
// How far back a deployment can still be rolled back to, or an open tab still load its pages.
const KEPT_DAYS = 60;
const KEPT_DEPLOYS = 10;
const DAY = 24 * 60 * 60 * 1_000;
const AT_ONCE = 16;

export type StaticStore = {
  list(prefix: string): Promise<R2Object[]>;
  get(key: string): Promise<Buffer | null>;
  put(key: string, bytes: Uint8Array, meta: PutMeta): Promise<void>;
  delete(key: string): Promise<void>;
};

const listStatic = async (store: StaticStore): Promise<R2Object[]> =>
  (await Promise.all(PREFIXES.map((prefix) => store.list(prefix)))).flat();

async function eachAtOnce<T>(items: readonly T[], run: (item: T) => Promise<void>): Promise<void> {
  const left = items.values();
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (const item of left) await run(item);
    }),
  );
}

// A file on disk and its name in the bucket.
export type BuiltFile = { key: string; file: string };

// Every file of a build's folder that a browser may ask for. Source maps stay out of the public bucket.
export async function builtFiles(dir: string, prefix: string): Promise<BuiltFile[]> {
  const found = await readdir(dir, { recursive: true, withFileTypes: true });
  return found
    .filter((entry) => entry.isFile() && !entry.name.endsWith(".map"))
    .map((entry) => {
      const file = path.join(entry.parentPath, entry.name);
      return { key: prefix + path.relative(dir, file).split(path.sep).join("/"), file };
    });
}

// What the CDN would pack itself is packed here once, as tightly as it goes: a tenth to a sixth off every page.
const PACKED = /\.(js|css|svg|json)$/;

// R2 may hand a packed file back unpacked already.
function unpacked(stored: Buffer | null): Buffer {
  if (!stored) return Buffer.alloc(0);
  try {
    return brotliDecompressSync(stored);
  } catch {
    return stored;
  }
}

export type StaticUpload = { files: string[]; uploaded: number; bytes: number };

export async function uploadStaticFiles(
  built: readonly BuiltFile[],
  store: StaticStore,
  now = Date.now(),
  // What else this deploy uses, so the clean-up keeps it: the day's pages, which are written over every day.
  used: readonly string[] = [],
): Promise<StaticUpload> {
  const files = built.map(({ key }) => key).sort();
  if (!files.some((key) => key.startsWith(STATIC_PREFIX) && key.endsWith(".js")))
    throw new Error("No built scripts.");
  // First, so a clean-up running beside this one already knows these files are in use.
  const deploy = `${DEPLOYS_PREFIX}${new Date(now).toISOString()}.json`;
  await store.put(deploy, Buffer.from(JSON.stringify([...files, ...used])), {
    type: "application/json",
    cache: "no-store",
  });
  const there = new Map((await listStatic(store)).map((item) => [item.key, item]));
  const stats: StaticUpload = { files, uploaded: 0, bytes: 0 };
  await eachAtOnce(built, async ({ key, file }) => {
    const raw = await readFile(file);
    const packed = PACKED.test(key);
    const bytes = packed ? brotliCompressSync(raw) : raw;
    const had = there.get(key);
    if (had) {
      const asBefore = had.etag
        ? had.etag === createHash("md5").update(bytes).digest("hex")
        : had.size === bytes.length;
      // Another version of the packer packs the same file another way.
      const same = asBefore || (packed && raw.equals(unpacked(await store.get(key))));
      // Names carry a hash of what they hold. Writing over one would break the pages already using it.
      if (!same) throw new Error(`${key} is in the bucket with other contents.`);
      return;
    }
    await store.put(key, bytes, {
      type: contentType(key) ?? "application/octet-stream",
      cache: packed ? `${IMMUTABLE}, no-transform` : IMMUTABLE,
      ...(packed && { encoding: "br" }),
    });
    stats.uploaded += 1;
    stats.bytes += bytes.length;
  });
  return stats;
}

// The finished pages' script under the one name they know (src/lean/paths.ts LIVE_SCRIPT), written over by each deploy, and
// so kept an hour, not a year. Its later parts are named from its own folder.
export async function uploadLiveScript(file: string, store: StaticStore): Promise<void> {
  const cache = "public, max-age=3600, stale-while-revalidate=86400, no-transform";
  await store.put(
    `${LEAN_ASSET_PREFIX}${path.basename(file)}`,
    brotliCompressSync(await readFile(file)),
    {
      type: "text/javascript; charset=utf-8",
      cache,
      encoding: "br",
    },
  );
}

// Deletes the files that no deploy of the last KEPT_DAYS, nor any of the last KEPT_DEPLOYS, was built with.
export async function pruneStaticFiles(store: StaticStore, now = Date.now()): Promise<number> {
  const deploys = (await store.list(DEPLOYS_PREFIX)).map(({ key }) => key).sort();
  const old = deploys.slice(0, -KEPT_DEPLOYS).filter((key) => {
    const at = Date.parse(key.slice(DEPLOYS_PREFIX.length, -".json".length));
    return now - at > KEPT_DAYS * DAY;
  });
  if (old.length === 0) return 0;
  const used = new Set<string>();
  await eachAtOnce(
    deploys.filter((key) => !old.includes(key)),
    async (key) => {
      const list = await store.get(key);
      if (!list) throw new Error(`${key} can't be read, so nothing was deleted.`);
      for (const file of JSON.parse(list.toString("utf8")) as string[]) used.add(file);
    },
  );
  // A finished company page may be older than any deploy kept here: its fonts and drawings stay (15 small files).
  const paged = (key: string) => key.startsWith(LEAN_ASSET_PREFIX) && !/\.(js|css)$/.test(key);
  const dead = (await listStatic(store)).filter(({ key }) => !used.has(key) && !paged(key));
  await eachAtOnce(dead, ({ key }) => store.delete(key));
  await eachAtOnce(old, (key) => store.delete(key));
  return dead.length;
}

// Asks for one file of each kind as a page of ours would, and throws when a browser would refuse it. Each is asked for
// twice without naming a site first, as crawlers do: the CDN then keeps that answer, and hands the same one to browsers,
// so it must let our pages read the file too (the CDN's header rule, docs/static-files.md).
export async function checkStaticFiles(url: string, files: string[], origin: string) {
  const ask = async (key: string, headers: Record<string, string>) => {
    const res = await fetch(`${url}/${key}`, { headers, signal: AbortSignal.timeout(20_000) });
    await res.body?.cancel();
    return res;
  };
  const kinds = [".js", ".css", ".woff2", ".json"].flatMap((kind) =>
    PREFIXES.flatMap(
      (prefix) => files.find((file) => file.startsWith(prefix) && file.endsWith(kind)) ?? [],
    ),
  );
  await Promise.all(
    kinds.map(async (key) => {
      await ask(key, {});
      await ask(key, {});
      const res = await ask(key, { Origin: origin });
      const allowed = res.headers.get("access-control-allow-origin");
      if (!res.ok || (allowed !== origin && allowed !== "*"))
        throw new Error(`${url}/${key}: ${res.status}, allowed for ${allowed ?? "no other site"}.`);
      const type = res.headers.get("content-type");
      if (type !== contentType(key)) throw new Error(`${url}/${key} is served as ${type}.`);
    }),
  );
}
