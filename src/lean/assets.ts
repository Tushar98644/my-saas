// The hashed files a lean page links to (written by scripts/site-build/lean-build.ts into public/_l/a), as served paths.
// The fonts' rules in a sheet, printed in every page.
export const FACES = /@font-face\{[^}]*\}/g;

export type LeanAssets = {
  css: string;
  // The shared deferred script: menu, sign-in swap, language hint, analytics, ?ref= and ?code=.
  js: string;
  // A light page's own sheet, when it is a file on the CDN (./app/build.ts).
  sheet?: string;
  // The salary calculator's own script.
  calc: string;
  // Geist (latin) for text and Newsreader (latin, one size) for titles, the two preloaded fonts.
  font: string;
  title: string;
  // Otto's poses as static drawings, by pose name.
  otto: Record<string, string>;
  // The pages' own scripts, by PAGE_SCRIPTS name.
  scripts: PageScripts;
  // The sheet's classes the scripts may add (./sheet.ts).
  scripted?: string[];
};

// The scripts only some pages load, by their file in src/lean/client: a resume example's button, a blog article's
// contents and copy button, an ATS guide's job link check, the pay calculators of Brazil (net pay, and one script for
// its five labour calculators), Spain, Mexico and India, the hiring report's citation copy button and the hiring
// signals waitlist.
export const PAGE_SCRIPTS = {
  example: "example",
  blog: "blog",
  jobLink: "job-link",
  brNet: "br-net",
  brLabor: "br-labor",
  esNet: "es-net",
  mxNet: "mx-net",
  mxLabor: "mx-labor",
  inHand: "in-hand",
  inLabour: "in-labour",
  copy: "copy",
  waitlist: "waitlist",
} as const;
export type PageScripts = Record<keyof typeof PAGE_SCRIPTS, string>;

export function pageScripts(address: (name: string) => string): PageScripts {
  return Object.fromEntries(
    Object.entries(PAGE_SCRIPTS).map(([key, name]) => [key, address(name)]),
  ) as PageScripts;
}

// Stand-ins for tests, which render templates without building the assets: names as long as the real ones, so
// byte budgets measure what ships.
export const TEST_ASSETS: LeanAssets = {
  css: "/_l/a/s.00000000.css",
  js: "/_l/a/a.00000000.js",
  calc: "/_l/a/calc.00000000.js",
  font: "/_l/a/t.00000000.woff2",
  title: "/_l/a/n.00000000.woff2",
  otto: {
    read: "/_l/a/o-read.00000000.svg",
    worried: "/_l/a/o-worried.00000000.svg",
    point: "/_l/a/o-point.00000000.svg",
  },
  scripts: pageScripts((name) => `/_l/a/${name}.00000000.js`),
};

// Where scripts/site-build/lean-build.ts lists the built names (under public/), for pages printed at request time: next.config.ts
// reads it at build time and inlines it as process.env.LEAN_ASSETS into the route handlers (src/lean/pages/company.tsx).
export const LEAN_ASSET_MANIFEST = "_l/assets.json";

// The built assets' names in a route handler. Missing only when the lean build hasn't run (bun scripts/site-build/lean-build.ts,
// part of `bun run build`; run it once before `next dev`): the page then fails, so ISR keeps the last good copy.
export function builtAssets(): LeanAssets {
  const names = process.env.LEAN_ASSETS;
  if (!names)
    throw new Error(
      "lean assets missing: run `bun scripts/site-build/lean-build.ts` before next build or dev",
    );
  return JSON.parse(names) as LeanAssets;
}
