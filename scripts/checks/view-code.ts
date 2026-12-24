// Without its script named in the HTML, a page's code loads only after everything else has run.
import { existsSync, globSync, readFileSync } from "node:fs";
import path from "node:path";
import { KEPT_VIEWS } from "@/features/dashboard/components/open-view";

const DIST = process.env.OTTO_NEXT_DIST_DIR?.trim() || ".next";
// On Vercel, Next.js keeps printed pages in route-cache, under a hash of their source file.
const PAGES = "server/{app,route-cache/APP_PAGE/*/$}/en";

const scripts = KEPT_VIEWS.map((view) => {
  const [file] = globSync(`${PAGES}${view}.html`, { cwd: DIST });
  if (!file) throw new Error(`No printed HTML of ${view}`);
  const html = readFileSync(path.join(DIST, file), "utf8");
  return new Set(html.match(/(?<= (?:src|href)=")[^"]+\.js(?=["?])/g));
});
const late = KEPT_VIEWS.filter((_, i) =>
  [...scripts[i]!].every((file) => scripts.every((page) => page.has(file))),
);
if (late.length) throw new Error(`No script of its own in the HTML of ${late.join(", ")}`);

const gone = scripts
  .flatMap((page) => [...page])
  .filter((file) => !existsSync(path.join(DIST, file.replace(/^.*\/_next\//, ""))));
if (gone.length) throw new Error(`The HTML names scripts that aren't there: ${gone.join(", ")}`);
