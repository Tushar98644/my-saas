import { spawn } from "node:child_process";
import { mkdir, readdir, rm } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { PGLITE_EXTENSIONS } from "@/db/pglite-extensions";

// The job database folder (PGlite) to one tar.zst archive and back, with the system's tar and zstd (both on GitHub's
// Ubuntu runner): native and multi-threaded, far faster than packing in JS.

function run(script: string, args: string[], input?: Uint8Array): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const child = spawn("bash", ["-c", `set -o pipefail; ${script}`, "job-db", ...args], {
      // macOS tar would add ._ files for extended attributes.
      env: { ...process.env, COPYFILE_DISABLE: "1" },
      stdio: ["pipe", "pipe", "pipe"],
    });
    const out: Buffer[] = [];
    const err: Buffer[] = [];
    child.stdout.on("data", (chunk: Buffer) => out.push(chunk));
    child.stderr.on("data", (chunk: Buffer) => err.push(chunk));
    child.on("error", reject);
    child.on("close", (code) =>
      code === 0
        ? resolve(Buffer.concat(out))
        : reject(
            new Error(
              `${script.split(" ")[0]} failed (${code}): ${Buffer.concat(err).toString().trim()}`,
            ),
          ),
    );
    child.stdin.on("error", () => undefined);
    child.stdin.end(input);
  });
}

// zstd level 3: about as small as level 19 here (most bytes are Brotli'd already) in a fraction of the time.
export const packDir = (dir: string): Promise<Buffer> =>
  run('tar -C "$1" -cf - . | zstd -q -T0 -3 -c', [dir]);

// Into an empty folder: whatever was there goes first.
export async function unpackTo(archive: Uint8Array, dir: string): Promise<void> {
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  await run('zstd -q -d -c | tar -C "$1" -xf -', [dir], archive);
  if ((await readdir(dir)).length === 0) throw new Error("The job database archive was empty.");
}

// Before an archive is made: a clean open (PGlite replays its log if a step stopped without shutting down), a vacuum
// full and a clean shutdown, so the folder holds every page. Every save vacuums full: a plain vacuum only marks the
// space each day's rewritten board parts and history buckets leave behind, the files never shrink, and the database
// opens next day at its biggest size, which is what the room check (store.ts jobRoom) reads: 1,771 MB on disk held
// 300 MB of jobs and left room for none (2026-12-21). Old log segments are deleted, not kept for reuse, so the
// archive carries the data and not 100+ MB of spent log.
export async function settleDir(dir: string): Promise<{ mb: number }> {
  const client = new PGlite(dir, { extensions: PGLITE_EXTENSIONS });
  try {
    await client.exec("alter system set wal_recycle = off");
    await client.exec("alter system set min_wal_size = '32MB'");
    await client.exec("select pg_reload_conf()");
    // One statement a call: VACUUM can't run inside the transaction a multi-statement call makes.
    await client.exec("vacuum full");
    await client.exec("analyze");
    // The second checkpoint lets the first one's segments go.
    await client.exec("checkpoint");
    await client.exec("checkpoint");
    const { rows } = await client.query<{ bytes: string }>(
      "select pg_database_size(current_database())::text as bytes",
    );
    return { mb: Math.round(Number(rows[0]?.bytes ?? 0) / 1048576) };
  } finally {
    await client.close();
  }
}
