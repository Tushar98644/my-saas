// The hashed files a lean page links to (written by scripts/lean-build.ts into public/_l/a), as served paths.
export type LeanAssets = {
  css: string;
  // The shared deferred script: menu, sign-in swap, language hint, analytics, ?ref= and ?code=.
  js: string;
  // The salary calculator's own script.
  calc: string;
  // Inter (latin, with the optical-size axis), the one preloaded font.
  font: string;
  // Otto's poses as static drawings, by pose name.
  otto: Record<string, string>;
  // The pricing page's own files (src/lean/pricing-build.ts): its script in each language, Otto pointing (with his
  // blink) and his head for the note under the plans.
  pricing?: PricingAssets;
  // The guide pages' own scripts (src/lean/client): a resume example's button, a blog article's contents and copy
  // button, an ATS guide's job link check, and the net pay calculators of Brazil, Spain and Mexico.
  guides?: GuideAssets;
  // The job list pages' own scripts (src/lean/lists-build.ts): the hiring report's copy button and the hiring
  // signals waitlist.
  lists?: ListAssets;
};

export type PricingAssets = { js: Record<string, string>; otto: string; mark: string };
export type GuideAssets = {
  example: string;
  blog: string;
  jobLink: string;
  brNet: string;
  // Brazil's five labour calculators (rescisão, férias, hora extra, FGTS, 13º), one script.
  brLabor: string;
  esNet: string;
  mxNet: string;
  mxLabor: string;
};
export type ListAssets = { copy: string; waitlist: string };

// Stand-ins for tests, which render templates without building the assets: names as long as the real ones, so
// byte budgets measure what ships.
export const TEST_ASSETS: LeanAssets = {
  css: "/_l/a/s.00000000.css",
  js: "/_l/a/a.00000000.js",
  calc: "/_l/a/calc.00000000.js",
  font: "/_l/a/i.00000000.woff2",
  otto: {
    read: "/_l/a/o-read.00000000.svg",
    worried: "/_l/a/o-worried.00000000.svg",
    point: "/_l/a/o-point.00000000.svg",
  },
  pricing: {
    js: Object.fromEntries(
      ["en", "es", "pt-BR", "fr", "de"].map((locale) => [locale, `/_l/a/pr-${locale}.00000000.js`]),
    ),
    otto: "/_l/a/o-point-b.00000000.svg",
    mark: "/_l/a/o-mark.00000000.svg",
  },
  guides: {
    example: "/_l/a/example.00000000.js",
    blog: "/_l/a/blog.00000000.js",
    jobLink: "/_l/a/job-link.00000000.js",
    brNet: "/_l/a/br-net.00000000.js",
    brLabor: "/_l/a/br-labor.00000000.js",
    esNet: "/_l/a/es-net.00000000.js",
    mxNet: "/_l/a/mx-net.00000000.js",
    mxLabor: "/_l/a/mx-labor.00000000.js",
  },
  lists: { copy: "/_l/a/copy.00000000.js", waitlist: "/_l/a/waitlist.00000000.js" },
};

// Where scripts/lean-build.ts lists the built names (under public/), for pages printed at request time: next.config.ts
// reads it at build time and inlines it as process.env.LEAN_ASSETS into the route handlers (src/lean/pages/company.tsx).
export const LEAN_ASSET_MANIFEST = "_l/assets.json";

// The built assets' names in a route handler. Missing only when the lean build hasn't run (bun scripts/lean-build.ts,
// part of `bun run build`; run it once before `next dev`): the page then fails, so ISR keeps the last good copy.
export function builtAssets(): LeanAssets {
  const names = process.env.LEAN_ASSETS;
  if (!names)
    throw new Error(
      "lean assets missing: run `bun scripts/lean-build.ts` before next build or dev",
    );
  return JSON.parse(names) as LeanAssets;
}
