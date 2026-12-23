// Fails the build when the printed HTML of a dashboard page (features/dashboard/components/views.tsx) names no script
// of its own: the browser would ask for that page's code only once everything else has loaded and run. Fails too when it
// names a script that isn't there.
import { existsSync, globSync, readFileSync } from "node:fs";
import path from "node:path";
import { KEPT_VIEWS } from "@/features/dashboard/components/open-view";

const DIST = process.env.OTTO_NEXT_DIST_DIR?.trim() || ".next";
// On Vercel (NEXT_ADAPTER_PATH) Next.js keeps the printed pages in route-cache, under a hash of their source file.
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
