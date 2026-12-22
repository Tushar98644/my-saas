// Builds the lean pages (docs/page-weight/architecture.md): hashed assets into public/_l/a, then every published
// salary hub and salary amount page into public/_l/p. Run by scripts/site-build/lean-build.ts before `next build`; the output is git-ignored.
import { createHash } from "node:crypto";
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { ENABLED_LOCALES, type Locale } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import { isPublished } from "@/i18n/publish";
import { payAmountPath, payAmountsFor } from "@/features/salaries/lib/amounts";
import { LABOR_KINDS } from "@/features/salaries/lib/br-labor-form";
import { BR_LABOR_SLUG } from "@/features/salaries/lib/br-labor-words";
import { BR_NET_SLUG } from "@/features/salaries/lib/br-net-words";
import { ES_NET_SLUG } from "@/features/salaries/lib/es-net-words";
import { IN_HAND_HUB_SLUG, IN_LABOUR_META } from "@/features/salaries/lib/in-copy";
import { IN_LABOUR_KINDS } from "@/features/salaries/lib/in-labour";
import { IN_LPAS, lpaSlug } from "@/features/salaries/lib/in-tax";
import { MX_AGUINALDO_SLUG, MX_FINIQUITO_SLUG } from "@/features/salaries/lib/mx-labor-words";
import { MX_NET_SLUG } from "@/features/salaries/lib/mx-net-words";
import { LEAN_ASSET_MANIFEST, PAGE_SCRIPTS, pageScripts, type LeanAssets } from "./assets";
import { payPageFile } from "./pages/salary-parts";
import { renderSalaryAmount } from "./pages/salary-amount";
import { renderSalaryLabor } from "./pages/salary-br-labor";
import { renderSalaryEsNet } from "./pages/salary-es-net";
import { renderSalaryHub, SALARY_HUB_PATH, salaryHubFile } from "./pages/salary-hub";
import { renderInLabour } from "./pages/salary-in-labour";
import { renderInHandHub, renderLpaPage } from "./pages/salary-lpa";
import { renderSalaryMxAguinaldo, renderSalaryMxFiniquito } from "./pages/salary-mx-labor";
import { renderSalaryMxNet } from "./pages/salary-mx-net";
import { renderSalaryNet } from "./pages/salary-net";
import { renderSalaryWeek, SALARY_WEEK_SLUG } from "./pages/salary-week";
import { LEAN_ASSET_DIR, LEAN_PAGE_DIR, LIVE_SCRIPT } from "./paths";
import { servedAsset } from "./served";
import { classesIn, sheetInside } from "./sheet";
import { writeGuidePages } from "./guides-build";

const LEAN = path.join(process.cwd(), "src/lean");

const hashOf = (content: string | Uint8Array) =>
  createHash("sha256").update(content).digest("hex").slice(0, 8);

async function writeHashed(
  publicDir: string,
  name: string,
  ext: string,
  content: string | Uint8Array,
): Promise<string> {
  const file = `${name}.${hashOf(content)}.${ext}`;
  await writeFile(path.join(publicDir, LEAN_ASSET_DIR, file), content);
  return servedAsset(file);
}

// Otto as a still drawing (no loop; an <img> can't run the page's CSS), in his own colours.
async function ottoSvg(pose: "read" | "worried" | "point"): Promise<string> {
  const [{ renderToStaticMarkup }, { drawOtto }, { OTTO_VIEWBOX }] = await Promise.all([
    import("react-dom/server"),
    import("@/components/mascot/draw-otto"),
    import("@/components/mascot/palette"),
  ]);
  const drawing = renderToStaticMarkup(
    drawOtto(pose, { animated: false, lively: false, settle: false, themed: false }),
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${OTTO_VIEWBOX}">${drawing}</svg>`;
}

// site.css through Tailwind (only its @apply rules and the theme they use) and lightningcss.
type Fonts = Record<"text" | "signs" | "title" | "mono", string>;
async function buildCss(fonts: Fonts): Promise<string> {
  const [{ compile }, { transform, browserslistToTargets }] = await Promise.all([
    import("@tailwindcss/node"),
    import("lightningcss"),
  ]);
  const source = await readFile(path.join(LEAN, "site.css"), "utf8");
  const compiler = await compile(source, { base: LEAN, onDependency: () => {} });
  const css = compiler
    .build([])
    .replaceAll("lean-font:text", fonts.text)
    .replaceAll("lean-font:signs", fonts.signs)
    .replaceAll("lean-font:title", fonts.title)
    .replaceAll("lean-font:mono", fonts.mono);
  const { code } = transform({
    filename: "site.css",
    code: Buffer.from(css),
    minify: true,
    targets: browserslistToTargets(["chrome 111", "safari 16.4", "firefox 128"]),
  });
  return code.toString();
}

// Bun's bundler, typed here: the project has no Bun type definitions (scripts run under Bun, tests under Node).
type BunBuildOutput = { path: string; kind: string; text(): Promise<string> };
type BunBuild = (options: Record<string, unknown>) => Promise<{
  success: boolean;
  logs: unknown[];
  outputs: BunBuildOutput[];
}>;

const PRODUCTION = { "process.env.NODE_ENV": JSON.stringify("production") };

// Bundles src/lean/client/<name>.ts for each name into public/_l/a, and returns where each one is served.
async function bundle(
  publicDir: string,
  names: readonly string[],
  options: Record<string, unknown> = {},
): Promise<(name: string) => string> {
  const bun = (globalThis as { Bun?: { build: BunBuild } }).Bun;
  if (!bun) throw new Error("run this under Bun: bun scripts/site-build/lean-build.ts");
  const result = await bun.build({
    entrypoints: names.map((name) => path.join(LEAN, `client/${name}.ts`)),
    target: "browser",
    format: "esm",
    minify: true,
    naming: { entry: "[name].[hash].[ext]" },
    define: PRODUCTION,
    tsconfig: path.join(process.cwd(), "tsconfig.json"),
    ...options,
  });
  if (!result.success)
    throw new AggregateError(result.logs, `lean scripts failed: ${names.join()}`);
  const served = new Map<string, string>();
  for (const output of result.outputs) {
    const file = path.basename(output.path);
    await writeFile(path.join(publicDir, LEAN_ASSET_DIR, file), await output.text());
    if (output.kind === "entry-point") served.set(file.split(".")[0]!, servedAsset(file));
  }
  return (name) => {
    const address = served.get(name);
    if (!address) throw new Error(`lean scripts: ${name} has no output`);
    return address;
  };
}

async function buildScript(publicDir: string): Promise<string> {
  const hints = Object.fromEntries(
    await Promise.all(
      ENABLED_LOCALES.filter((locale) => locale !== "en").map(async (locale) => [
        locale,
        (await loadMessages(locale, "site")).languageHint,
      ]),
    ),
  );
  const served = await bundle(publicDir, ["a"], {
    splitting: true,
    modulePreload: false,
    naming: { entry: "[name].[hash].[ext]", chunk: "c.[hash].[ext]" },
    env: "NEXT_PUBLIC_*",
    define: { ...PRODUCTION, __LEAN_HINTS__: JSON.stringify(hints) },
  });
  const js = served("a");
  await copyFile(
    path.join(publicDir, LEAN_ASSET_DIR, path.basename(js)),
    path.join(publicDir, LIVE_SCRIPT),
  );
  return js;
}

async function buildAssets(publicDir: string): Promise<LeanAssets> {
  await mkdir(path.join(publicDir, LEAN_ASSET_DIR), { recursive: true });
  const [text, signs, title, mono] = await Promise.all(
    // The light pages (./app) serve the same files under the same names, so a browser fetches each once.
    (["geist-latin", "geist-signs", "newsreader-title-latin", "geist-mono-latin"] as const).map(
      async (name) =>
        writeHashed(
          publicDir,
          name,
          "woff2",
          await readFile(path.join(LEAN, "fonts", `${name}.woff2`)),
        ),
    ),
  );
  if (!text || !signs || !title || !mono) throw new Error("lean fonts missing");
  const sheet = await buildCss({ text, signs, title, mono });
  const css = await writeHashed(publicDir, "s", "css", sheet);
  const read = await writeHashed(publicDir, "o-read", "svg", await ottoSvg("read"));
  // The lean 404 (src/lean/pages/not-found.tsx), as the App Router's not-found page draws him.
  const worried = await writeHashed(publicDir, "o-worried", "svg", await ottoSvg("worried"));
  // A resume example's closing panel (src/lean/pages/resume-examples.tsx).
  const point = await writeHashed(publicDir, "o-point", "svg", await ottoSvg("point"));
  const js = await buildScript(publicDir);
  // Built apart from the shared script, so no chunk of theirs ever lands in a.js's imports.
  const own = await bundle(publicDir, ["calc", ...Object.values(PAGE_SCRIPTS)]);
  const folder = path.join(publicDir, LEAN_ASSET_DIR);
  const code = (await readdir(folder)).filter((file) => file.endsWith(".js"));
  const texts = await Promise.all(code.map((file) => readFile(path.join(folder, file), "utf8")));
  const assets = {
    css,
    js,
    calc: own("calc"),
    font: text,
    title,
    otto: { read, worried, point },
    scripts: pageScripts(own),
    scripted: classesIn(sheet, texts.join("\n")),
  };
  // The names for pages printed at request time (company pages): next.config.ts inlines this file.
  await writeFile(path.join(publicDir, LEAN_ASSET_MANIFEST), JSON.stringify(assets));
  return assets;
}

export type LeanPage = { locale: Locale; path: string; file: string };

// The guides and calculators that exist in one language only, beside its amount pages.
export const ONE_LANGUAGE_PAGES: readonly {
  locale: Locale;
  slug: string;
  render: (assets: LeanAssets) => Promise<string>;
}[] = [
  { locale: "pt-BR", slug: SALARY_WEEK_SLUG, render: (assets) => renderSalaryWeek(assets) },
  { locale: "pt-BR", slug: BR_NET_SLUG, render: renderSalaryNet },
  ...LABOR_KINDS.map((kind) => ({
    locale: "pt-BR" as const,
    slug: BR_LABOR_SLUG[kind],
    render: (assets: LeanAssets) => renderSalaryLabor(kind, assets),
  })),
  { locale: "es", slug: ES_NET_SLUG, render: renderSalaryEsNet },
  { locale: "es", slug: MX_NET_SLUG, render: renderSalaryMxNet },
  { locale: "es", slug: MX_FINIQUITO_SLUG, render: renderSalaryMxFiniquito },
  { locale: "es", slug: MX_AGUINALDO_SLUG, render: renderSalaryMxAguinaldo },
  { locale: "en", slug: IN_HAND_HUB_SLUG, render: renderInHandHub },
  ...IN_LPAS.map((lpa) => ({
    locale: "en" as const,
    slug: lpaSlug(lpa),
    render: (assets: LeanAssets) => renderLpaPage(lpa, assets),
  })),
  ...IN_LABOUR_KINDS.map((kind) => ({
    locale: "en" as const,
    slug: IN_LABOUR_META[kind].slug,
    render: (assets: LeanAssets) => renderInLabour(kind, assets),
  })),
];

// Every salary amount page in every language that publishes the salary calculator, and nothing for the rest:
// a language that doesn't publish it has no file, so its address is a 404. A language's monthly amounts
// (src/features/salaries/lib/amounts.ts payAmountsFor) are in that language only.
export async function writeSalaryPages(
  publicDir: string,
  assets: LeanAssets,
  published: (locale: Locale, path: string) => Promise<boolean> = isPublished,
): Promise<LeanPage[]> {
  const pages: LeanPage[] = [];
  const write = async (locale: Locale, slug: string, render: () => Promise<string>) => {
    const page = { locale, path: payAmountPath(slug), file: payPageFile(locale, slug) };
    if (!(await published(locale, page.path))) return;
    const target = path.join(publicDir, page.file);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, await render());
    pages.push(page);
  };
  for (const locale of ENABLED_LOCALES) {
    for (const item of payAmountsFor(locale)) {
      await write(locale, item.slug, () => renderSalaryAmount(locale, item, assets));
    }
  }
  for (const { locale, slug, render } of ONE_LANGUAGE_PAGES) {
    await write(locale, slug, () => render(assets));
  }
  return pages;
}

// The salary hub in each language that publishes it; the rest have no file, so their address is a 404.
export async function writeSalaryHubs(
  publicDir: string,
  assets: LeanAssets,
  published: (locale: Locale, path: string) => Promise<boolean> = isPublished,
): Promise<LeanPage[]> {
  const pages: LeanPage[] = [];
  for (const locale of ENABLED_LOCALES) {
    if (!(await published(locale, SALARY_HUB_PATH))) continue;
    const file = salaryHubFile(locale);
    const target = path.join(publicDir, file);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, await renderSalaryHub(locale, assets));
    pages.push({ locale, path: SALARY_HUB_PATH, file });
  }
  return pages;
}

export async function buildLean(publicDir = path.join(process.cwd(), "public")) {
  await rm(path.join(publicDir, "_l"), { recursive: true, force: true });
  const assets = await buildAssets(publicDir);
  const pages = [
    ...(await writeSalaryHubs(publicDir, assets)),
    ...(await writeSalaryPages(publicDir, assets)),
    ...(await writeGuidePages(publicDir, assets)),
  ];
  const inside = await sheetInside(assets, publicDir);
  for (const { file } of pages) {
    const page = path.join(publicDir, file);
    await writeFile(page, inside(await readFile(page, "utf8")));
  }
  return { assets, pages, pageDir: path.join(publicDir, LEAN_PAGE_DIR) };
}
