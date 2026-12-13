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
};

// Stand-ins for tests, which render templates without building the assets: names as long as the real ones, so
// byte budgets measure what ships.
export const TEST_ASSETS: LeanAssets = {
  css: "/_l/a/s.00000000.css",
  js: "/_l/a/a.00000000.js",
  calc: "/_l/a/calc.00000000.js",
  font: "/_l/a/i.00000000.woff2",
  otto: { read: "/_l/a/o-read.00000000.svg", worried: "/_l/a/o-worried.00000000.svg" },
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
