// Puts the build's scripts, styles, fonts and pictures in the public bucket (docs/static-files.md). Runs after next build; does
// nothing unless this is a production build with STATIC_FILES_URL set. A failure fails the build, so a deployment whose
// files aren't there never goes live.
import path from "node:path";
import { bucketName } from "@/features/jobs/lib/files/layout";
import { R2Client, r2ConfigFromEnv } from "@/lib/r2/client";
import { absoluteUrl } from "@/lib/seo/urls";
import { LEAN_ASSET_DIR, LEAN_ASSET_PREFIX, LIVE_SCRIPT } from "@/lean/paths";
import { pictureFiles, PICTURES_PREFIX, picturesVersion } from "@/lib/assets/pictures-version";
import {
  builtFiles,
  checkStaticFiles,
  pruneStaticFiles,
  STATIC_PREFIX,
  uploadLiveScript,
  uploadStaticFiles,
  type StaticStore,
} from "@/lib/assets/static-files";
import { staticFilesUrl } from "@/lib/assets/static-files-url";

const url = staticFilesUrl(process.env);
if (!url) {
  console.log("[static-files] off: the site serves its own files.");
  process.exit(0);
}
const config = r2ConfigFromEnv("static");
if (!config)
  throw new Error("STATIC_FILES_URL is set: R2_ACCOUNT_ID and the R2_STATIC_ keys must be too.");

const client = new R2Client(config);
const bucket = bucketName("public");
const store: StaticStore = {
  list: (prefix) => client.list(bucket, prefix),
  get: (key) => client.get(bucket, key),
  put: (key, bytes, meta) => client.put(bucket, key, bytes, meta),
  delete: (key) => client.delete(bucket, key),
};

const dist = process.env.OTTO_NEXT_DIST_DIR?.trim() || ".next";
const pub = path.join(process.cwd(), "public");
const pictures = `${PICTURES_PREFIX}${picturesVersion(pub)}/`;
const built = await Promise.all([
  builtFiles(path.join(dist, "static"), STATIC_PREFIX),
  // All but the shared script's live copy, whose name never changes.
  builtFiles(path.join(pub, LEAN_ASSET_DIR), LEAN_ASSET_PREFIX).then((found) =>
    found.filter(({ key }) => `/${LEAN_ASSET_DIR}/${path.basename(key)}` !== LIVE_SCRIPT),
  ),
  pictureFiles(pub).map((file) => ({ key: pictures + file, file: path.join(pub, file) })),
]);
const { files, uploaded, bytes } = await uploadStaticFiles(built.flat(), store);
await uploadLiveScript(path.join(pub, LIVE_SCRIPT), store);
await checkStaticFiles(url, files, new URL(absoluteUrl("/")).origin);
console.log(
  `[static-files] ${files.length} files at ${url}, ${uploaded} new (${Math.round(bytes / 1024)} KB).`,
);

try {
  const gone = await pruneStaticFiles(store);
  if (gone) console.log(`[static-files] ${gone} files of old deploys deleted.`);
} catch (error) {
  // The new files are up; the old ones can wait for the next deploy.
  console.warn("[static-files] clean-up failed:", error);
}
