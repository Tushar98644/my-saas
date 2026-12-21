import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { staticFilesUrl } from "./static-files-url";

// The folders of public/ whose files picture() (pictures.ts) hands out, and their address on the CDN.
export const PICTURE_FOLDERS = ["board", "brand", "formats"] as const;
export const PICTURES_PREFIX = "_next/pictures/";

// Every picture, as its path under public/.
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

// What picture() puts before a picture's path: "" where the site serves its own files.
export function picturesUrl(
  env: Readonly<Record<string, string | undefined>>,
  publicDir: string,
): string {
  const cdn = staticFilesUrl(env);
  return cdn ? `${cdn}/${PICTURES_PREFIX}${picturesVersion(publicDir)}` : "";
}
