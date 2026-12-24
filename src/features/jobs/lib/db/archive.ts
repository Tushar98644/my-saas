import { spawn } from "node:child_process";
import { mkdir, readdir, rm } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { PGLITE_EXTENSIONS } from "@/db/pglite-extensions";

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

// Level 3: most bytes are Brotli'd already, so level 19 saves little and takes far longer.
export const packDir = (dir: string): Promise<Buffer> =>
  run('tar -C "$1" -cf - . | zstd -q -T0 -3 -c', [dir]);

export async function unpackTo(archive: Uint8Array, dir: string): Promise<void> {
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  await run('zstd -q -d -c | tar -C "$1" -xf -', [dir], archive);
  if ((await readdir(dir)).length === 0) throw new Error("The job database archive was empty.");
}

// Always vacuum full: a plain vacuum never shrinks the files, whose size the room check reads.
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
