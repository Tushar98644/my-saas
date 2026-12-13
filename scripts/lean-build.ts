// Writes the lean pages and their assets into public/_l before `next build` (package.json "build"); see
// docs/page-weight/architecture.md. Run it alone before `next dev` to see lean pages locally.
import { buildLean } from "@/lean/build";

const started = performance.now();
const { assets, pages } = await buildLean();
const ms = Math.round(performance.now() - started);
console.log(
  `lean: ${pages.length} pages, css ${assets.css}, js ${assets.js}, calc ${assets.calc} (${ms} ms)`,
);
