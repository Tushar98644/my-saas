// Writes the lean pages and their assets into public/_l before `next build` (package.json "build"); see
// docs/page-weight/architecture.md. Run it alone before `next dev` to see lean pages locally.
import path from "node:path";
import { picturesUrl } from "@/lib/assets/pictures-version";

// Set before the pages load: they read it as they do (src/lib/assets/pictures.ts).
process.env.PICTURES_URL = picturesUrl(process.env, path.join(process.cwd(), "public"));
const { buildLean } = await import("@/lean/build");
const { buildLight } = await import("@/lean/app/build");

const started = performance.now();
const { assets, pages } = await buildLean();
const ms = Math.round(performance.now() - started);
console.log(
  `lean: ${pages.length} pages, css ${assets.css}, js ${assets.js}, calc ${assets.calc} (${ms} ms)`,
);

const light = await buildLight(process.argv.includes("--dev"));
const kb = (bytes: number) => Math.round(bytes / 1024);
for (const { name, js, css } of light)
  console.log(`light: ${name} script ${kb(js)} KB, styles ${kb(css)} KB`);
