import { closeSync, mkdtempSync, openSync, readSync, rmSync, writeSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import { toTime } from "@/features/jobs/lib/posting/posting";
import { log } from "@/lib/log";
import { hash53 } from "../store/codes";
import type { WorkdayBoard } from "./careers";
import { plainText, snapshotUsable, STAPPLY_FILES, type StapplyFiles } from "./stapply";

// The posts of Workday jobs from Stapply's daily file (docs/job-sources.md, "Workday posts from a file"). Workday's own
// list names a job's title and place only, and each post is a request of its own: 750 a day of a shard's thousands.
// The file is 0.7 GB, so it is read once a run, a row group at a time, into a temporary file the site reads look into.

export type FiledPost = {
  text: string;
  location: string;
  country: string | null;
  type: string | null;
  remoteType: string | null;
  startedAt: number | null;
};
export type WorkdayPosts = {
  size: number;
  find: (board: WorkdayBoard, externalPath: string) => FiledPost | null;
  close: () => void;
};

type Row = {
  url: string;
  location?: string | null;
  country_iso?: string | null;
  employment_type?: string | null;
  posted_at?: string | null;
  is_stale?: boolean | null;
  raw?: string | null;
  description?: string | null;
};
const COLUMNS = [
  "url",
  "location",
  "country_iso",
  "employment_type",
  "posted_at",
  "is_stale",
  "raw",
  "description",
];

// "https://icon.wd3.myworkdayjobs.com/en-US/careers/job/Poland-Warsaw/Nurse_JR1": the site, then the job's own path.
const JOB_LINK =
  /^https:\/\/([a-z0-9-]+\.wd\d+\.myworkdayjobs\.com)\/(?:[a-z]{2}-[A-Z]{2}\/)?([^/?#]+)(\/job\/[^?#]+)/;
const siteKey = (host: string, site: string) => `${host}/${site}`.toLowerCase();
const REMOTE_TYPE = /"remoteType": ?"([^"\\]{1,60})"/;

// The posts of these sites' jobs, or null when there is no fresh file.
export async function readWorkdayPosts(
  boards: readonly WorkdayBoard[],
  now: number,
  files: StapplyFiles = STAPPLY_FILES,
): Promise<WorkdayPosts | null> {
  const sites = new Set(boards.map(({ host, site }) => siteKey(host, site)));
  const dir = mkdtempSync(path.join(tmpdir(), "workday-posts-"));
  const file = openSync(path.join(dir, "posts"), "w+");
  // Gone once it is closed, however the run ends.
  rmSync(dir, { recursive: true, force: true });
  // Each job's place in the file and its length, by its link's hash.
  const places = new Map<number, number>();
  const at: number[] = [];
  let end = 0;
  const siteOf = (url: string) => {
    const [, host, site, job] = JOB_LINK.exec(url) ?? [];
    const key = host && site && job ? siteKey(host, site) : "";
    return sites.has(key) ? key + job : null;
  };
  try {
    if (sites.size === 0 || !snapshotUsable(await files.manifest(), "workday", now))
      throw new Error("no fresh file");
    const wants = (row: Row) => !row.is_stale && siteOf(row.url) !== null;
    for await (const rows of files.rows("workday/jobs.parquet", COLUMNS, wants)) {
      const parts: Buffer[] = [];
      for (const row of rows) {
        if (!row.description) continue;
        const post: FiledPost = {
          text: row.description,
          location: row.location ?? "",
          country: row.country_iso ?? null,
          type: row.employment_type ?? null,
          remoteType: REMOTE_TYPE.exec(row.raw ?? "")?.[1] ?? null,
          startedAt: toTime(row.posted_at),
        };
        const bytes = deflateRawSync(JSON.stringify(post), { level: 1 });
        places.set(hash53(siteOf(row.url)!), at.length);
        at.push(end, bytes.length);
        end += bytes.length;
        parts.push(bytes);
      }
      writeSync(file, Buffer.concat(parts));
      // The lists are read meanwhile.
      await new Promise((resolve) => setImmediate(resolve));
    }
  } catch (error) {
    closeSync(file);
    const reason = error instanceof Error ? error.message.slice(0, 200) : "unknown";
    log.warn("jobs.workday_posts_skipped", { reason });
    return null;
  }
  return {
    size: places.size,
    find({ host, site }, externalPath) {
      const place = places.get(hash53(siteKey(host, site) + externalPath));
      if (place === undefined) return null;
      const bytes = Buffer.allocUnsafe(at[place + 1]!);
      readSync(file, bytes, 0, bytes.length, at[place]!);
      const post = JSON.parse(inflateRawSync(bytes).toString("utf8")) as FiledPost;
      return { ...post, text: plainText(post.text) };
    },
    close: () => closeSync(file),
  };
}
