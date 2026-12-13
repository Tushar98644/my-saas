// The pricing page's own lean files (docs/page-weight/REPORT.md 5, wave 9), written by build.ts into public/_l/a:
// its script once per language (the plan words it prints in the browser are baked in, so the page carries none),
// Otto pointing with his blink, and his head for the note under the plans.
import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { ENABLED_LOCALES } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import type { PricingAssets } from "./assets";
import type { PricingWords } from "./client/pricing";
import { LEAN_ASSET_DIR } from "./paths";

const LEAN = path.join(process.cwd(), "src/lean");

const hashOf = (content: string) => createHash("sha256").update(content).digest("hex").slice(0, 8);

async function writeHashed(publicDir: string, name: string, ext: string, content: string) {
  const file = `${name}.${hashOf(content)}.${ext}`;
  await writeFile(path.join(publicDir, LEAN_ASSET_DIR, file), content);
  return `/${LEAN_ASSET_DIR}/${file}`;
}

// The blink the App Router's Otto plays (globals.css otto-blink, motion-safe), inside the drawing, which an <img>
// runs on its own.
const BLINK =
  "<style>@media (prefers-reduced-motion:no-preference){.k{animation:b 6s ease-in-out infinite}}@keyframes b{0%,93%,to{scale:1 1}96%{scale:1 .1}}</style>";

async function ottoPointing(): Promise<string> {
  const [{ renderToStaticMarkup }, { drawOtto }, { OTTO_VIEWBOX }] = await Promise.all([
    import("react-dom/server"),
    import("@/components/mascot/draw-otto"),
    import("@/components/mascot/palette"),
  ]);
  const drawing = renderToStaticMarkup(
    drawOtto("point", { animated: true, lively: false, settle: false, themed: false }),
  ).replaceAll('class="motion-safe:animate-otto-blink"', 'class="k"');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${OTTO_VIEWBOX}">${BLINK}${drawing}</svg>`;
}

// OttoNote's head (site/otto-mark.tsx, in colour).
async function ottoMark(): Promise<string> {
  const [{ renderToStaticMarkup }, { createElement }, { OttoMark }] = await Promise.all([
    import("react-dom/server"),
    import("react"),
    import("@/components/site/otto-mark"),
  ]);
  return renderToStaticMarkup(createElement(OttoMark)).replace(
    /^<svg[^>]*>/,
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">',
  );
}

export async function pricingWords(
  locale: (typeof ENABLED_LOCALES)[number],
): Promise<PricingWords> {
  const [t, promo] = await Promise.all([
    loadMessages(locale, "pricing"),
    loadMessages(locale, "promo"),
  ]);
  return { prices: t.prices, plans: t.plans, copy: { free: { note: t.copy.free.note } }, promo };
}

type BunBuild = (options: Record<string, unknown>) => Promise<{
  success: boolean;
  logs: unknown[];
  outputs: { path: string; text(): Promise<string> }[];
}>;

async function pricingScript(publicDir: string, locale: string, words: PricingWords) {
  const bun = (globalThis as { Bun?: { build: BunBuild } }).Bun;
  if (!bun) throw new Error("scripts/lean-build.ts runs under Bun (bun scripts/lean-build.ts)");
  const result = await bun.build({
    entrypoints: [path.join(LEAN, "client/pricing.ts")],
    target: "browser",
    format: "esm",
    minify: true,
    naming: `pr-${locale}.[hash].[ext]`,
    env: "NEXT_PUBLIC_*",
    define: {
      "process.env.NODE_ENV": JSON.stringify("production"),
      __PRICING_WORDS__: JSON.stringify(words),
    },
    tsconfig: path.join(process.cwd(), "tsconfig.json"),
  });
  const [output] = result.outputs;
  if (!result.success || !output)
    throw new AggregateError(result.logs, "lean pricing script failed to build");
  const file = path.basename(output.path);
  await writeFile(path.join(publicDir, LEAN_ASSET_DIR, file), await output.text());
  return `/${LEAN_ASSET_DIR}/${file}`;
}

export async function buildPricingAssets(publicDir: string): Promise<PricingAssets> {
  const js: Record<string, string> = {};
  for (const locale of ENABLED_LOCALES) {
    js[locale] = await pricingScript(publicDir, locale, await pricingWords(locale));
  }
  return {
    js,
    otto: await writeHashed(publicDir, "o-point-b", "svg", await ottoPointing()),
    mark: await writeHashed(publicDir, "o-mark", "svg", await ottoMark()),
  };
}
