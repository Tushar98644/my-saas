// Puts the build's scripts, styles, fonts and pictures in the public bucket (docs/static-files.md). Runs after next build; does
// nothing unless this is a production build with STATIC_FILES_URL set. A failure fails the build, so a deployment whose
// files aren't there never goes live.
import { globSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { bucketName } from "@/features/jobs/lib/files/layout";
import { R2Client, r2ConfigFromEnv } from "@/lib/r2/client";
import { absoluteUrl } from "@/lib/seo/urls";
import { DAY_PAGES, dayFolder, DEPLOY_FILES } from "@/lean/app/day-pages";
import { putDayPage } from "@/lean/app/publish-day";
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
const buildId = (await readFile(path.join(dist, "BUILD_ID"), "utf8")).trim();
const built = await Promise.all([
  // Not the lists Next.js writes for the Pages Router: no page here loads them, and each build puts its own rewrites under
  // the same name (2026-12-24: that stopped a deploy).
  builtFiles(path.join(dist, "static"), STATIC_PREFIX).then((found) =>
    found.filter(({ key }) => !key.startsWith(`${STATIC_PREFIX}${buildId}/`)),
  ),
  // All but the shared script's live copy, whose name never changes.
  builtFiles(path.join(pub, LEAN_ASSET_DIR), LEAN_ASSET_PREFIX).then((found) =>
    found.filter(({ key }) => `/${LEAN_ASSET_DIR}/${path.basename(key)}` !== LIVE_SCRIPT),
  ),
  pictureFiles(pub).map((file) => ({ key: pictures + file, file: path.join(pub, file) })),
]);
const folder = dayFolder(process.env);
const dayFiles = folder ? [...DAY_PAGES, ...DEPLOY_FILES].map(({ file }) => folder + file) : [];
const { files, uploaded, bytes } = await uploadStaticFiles(
  built.flat(),
  store,
  Date.now(),
  dayFiles,
);
await uploadLiveScript(path.join(pub, LIVE_SCRIPT), store);
await checkStaticFiles(url, files, new URL(absoluteUrl("/")).origin);
console.log(
  `[static-files] ${files.length} files at ${url}, ${uploaded} new (${Math.round(bytes / 1024)} KB).`,
);

// The board's own pages, finished (docs/light-pages.md "The day's pages"). Read back, as the new deployment has no others.
if (folder) {
  // On Vercel, Next.js keeps the pages it printed in route-cache, under a hash of their source file.
  const read = (file: string) => {
    const [found] = globSync(`server/{app,route-cache/APP_ROUTE/*/$}/${file}`, { cwd: dist });
    if (!found) throw new Error(`The build printed no ${file}.`);
    return readFile(path.join(dist, found), "utf8");
  };
  await Promise.all([
    ...DAY_PAGES.map(async (page) => {
      const html = await read(page.built);
      // Read while the job files were out of reach, it would stay without jobs until the next daily run.
      if (page.view === "(site)" && !html.includes("data-job="))
        throw new Error(`${page.address} was printed without jobs. Deploy again.`);
      await putDayPage(store.put, folder, page, html);
    }),
    ...DEPLOY_FILES.map(async ({ file, type, built: from }) =>
      store.put(folder + file, Buffer.from(await read(from)), {
        type,
        cache: "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400",
      }),
    ),
  ]);
  await Promise.all(
    dayFiles.map(async (key) => {
      const res = await fetch(`${url}/${key}`, { signal: AbortSignal.timeout(20_000) });
      await res.body?.cancel();
      if (!res.ok) throw new Error(`${url}/${key}: ${res.status}`);
    }),
  );
  console.log(`[static-files] ${dayFiles.length} finished pages in ${folder}.`);
}

try {
  const gone = await pruneStaticFiles(store);
  if (gone) console.log(`[static-files] ${gone} files of old deploys deleted.`);
} catch (error) {
  // The new files are up; the old ones can wait for the next deploy.
  console.warn("[static-files] clean-up failed:", error);
}
