export const FACES = /@font-face\{[^}]*\}/g;

export type LeanAssets = {
  css: string;
  js: string;
  sheet?: string;
  calc: string;
  font: string;
  title: string;
  otto: Record<string, string>;
  scripts: PageScripts;
  scripted?: string[];
};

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

// Names as long as the real ones, so byte budgets measure what ships.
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

// next.config.ts inlines this file as process.env.LEAN_ASSETS into the route handlers.
export const LEAN_ASSET_MANIFEST = "_l/assets.json";

// Missing only when the lean build hasn't run: the page fails, so no broken copy is kept.
export function builtAssetNames(): string {
  const names = process.env.LEAN_ASSETS;
  if (!names)
    throw new Error(
      "lean assets missing: run `bun scripts/site-build/lean-build.ts` before next build or dev",
    );
  return names;
}

export function builtAssets(): LeanAssets {
  return JSON.parse(builtAssetNames()) as LeanAssets;
}
