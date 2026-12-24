import { globSync, readFileSync } from "node:fs";
import path from "node:path";
import { LEAN_PAGE_DIR } from "@/lean/paths";
import { complaints, isBroken, weighPage, type WeighedPage } from "@/lib/assets/page-limits";
import { staticFilesUrl } from "@/lib/assets/static-files-url";
import { absoluteUrl } from "@/lib/seo/urls";

if (!staticFilesUrl(process.env)) {
  console.log("[page-limits] off: the site serves its own files.");
  process.exit(0);
}

const DIST = process.env.OTTO_NEXT_DIST_DIR?.trim() || ".next";
const SITE = new URL(absoluteUrl("/")).host;
const pages = new Map<string, WeighedPage>();

function weigh(file: string, name: string) {
  const address = `/${name.replace(/\.(body|html)$/, "")}`.replace(/^\/en(?=\/|$)/, "") || "/";
  const page = weighPage(address, readFileSync(file, "utf8"), SITE);
  // A page without data is a file and a saved page both: neither may hide the other's faults.
  if (!pages.has(address) || isBroken(page)) pages.set(address, page);
}

const printed = path.join("public", LEAN_PAGE_DIR);
for (const name of globSync("**/*.html", { cwd: printed })) weigh(path.join(printed, name), name);

// On Vercel, Next.js keeps saved pages in route-cache, under a hash of their source file.
const server = path.join(DIST, "server");
for (const kept of ["app", "route-cache/APP_ROUTE/*/$"])
  for (const name of globSync(`${kept}/**/*.body`, { cwd: server })) {
    const file = path.join(server, name);
    const { headers } = JSON.parse(readFileSync(file.replace(/body$/, "meta"), "utf8")) as {
      headers?: Record<string, string>;
    };
    if (headers?.["content-type"]?.startsWith("text/html"))
      weigh(file, name.replace(/^(?:app|route-cache\/APP_ROUTE\/[^/]+\/\$)\//, ""));
  }
// Found nowhere, the pages would pass unseen.
for (const address of ["/", "/resume-builder"])
  if (!pages.has(address)) throw new Error(`[page-limits] no finished HTML of ${address} found`);

const all = [...pages.values()];
const wrong = complaints(all);
if (wrong.length > 0) {
  console.error(
    `[page-limits] The build stops here, and the live site stays as it is. A page that is too heavy costs us more each ` +
      `time it is read, and so does each file it loads from our own site (docs/light-pages.md "Limits"):`,
  );
  for (const line of wrong) console.error(`  ${line}`);
  process.exit(1);
}
const nearest = all.reduce((a, b) => (b.kb / b.limit > a.kb / a.limit ? b : a));
console.log(
  `[page-limits] ${all.length} pages are within their limits, and none loads a file from our own site. Nearest to its limit: ` +
    `${nearest.address}, ${Math.ceil(nearest.kb)} of ${nearest.limit} KB.`,
);
