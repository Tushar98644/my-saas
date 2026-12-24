import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { staticFilesUrl } from "./static-files-url";

export const PICTURE_FOLDERS = ["board", "brand", "formats"] as const;
export const PICTURES_PREFIX = "_next/pictures/";

export const pictureFiles = (publicDir: string): string[] =>
  PICTURE_FOLDERS.flatMap((folder) =>
    readdirSync(path.join(publicDir, folder), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
      .map((entry) =>
        path.relative(publicDir, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"),
      ),
  ).sort();

export function picturesVersion(publicDir: string): string {
  const hash = createHash("sha256");
  for (const file of pictureFiles(publicDir))
    hash.update(`${file}\0`).update(readFileSync(path.join(publicDir, file)));
  return hash.digest("hex").slice(0, 12);
}

export function picturesUrl(
  env: Readonly<Record<string, string | undefined>>,
  publicDir: string,
): string {
  const cdn = staticFilesUrl(env);
  return cdn ? `${cdn}/${PICTURES_PREFIX}${picturesVersion(publicDir)}` : "";
}

// For the pages printed on GitHub: call it before the pages load, some read the address while loading.
export function picturesOnCdn(publicDir = path.join(process.cwd(), "public")): void {
  process.env.PICTURES_URL = picturesUrl({ ...process.env, VERCEL_ENV: "production" }, publicDir);
}
