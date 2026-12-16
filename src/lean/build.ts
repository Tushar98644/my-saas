// Builds the lean pages (docs/page-weight/architecture.md): hashed assets into public/_l/a, then every published
// salary hub and salary amount page into public/_l/p. Run by scripts/lean-build.ts before `next build`; the output is git-ignored.
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { ENABLED_LOCALES, type Locale } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import { isPublished } from "@/i18n/publish";
import { payAmountPath, payAmountsFor } from "@/lib/pay/amounts";
import { LEAN_ASSET_MANIFEST, type GuideAssets, type LeanAssets } from "./assets";
import { renderSalaryAmount, salaryAmountFile } from "./pages/salary-amount";
import { renderSalaryHub, SALARY_HUB_PATH, salaryHubFile } from "./pages/salary-hub";
import {
  renderSalaryWeek,
  SALARY_WEEK_LOCALE,
  SALARY_WEEK_PATH,
  salaryWeekFile,
} from "./pages/salary-week";
import {
  renderSalaryNet,
  SALARY_NET_LOCALE,
  SALARY_NET_PATH,
  salaryNetFile,
} from "./pages/salary-net";
import {
  renderSalaryLabor,
  SALARY_LABOR_LOCALE,
  salaryLaborFile,
  salaryLaborPath,
} from "./pages/salary-br-labor";
import { LABOR_KINDS } from "@/lib/pay/br-labor-form";
import {
  renderSalaryEsNet,
  SALARY_ES_NET_LOCALE,
  SALARY_ES_NET_PATH,
  salaryEsNetFile,
} from "./pages/salary-es-net";
import {
  renderSalaryMxNet,
  SALARY_MX_NET_LOCALE,
  SALARY_MX_NET_PATH,
  salaryMxNetFile,
} from "./pages/salary-mx-net";
import {
  renderSalaryMxAguinaldo,
  renderSalaryMxFiniquito,
  SALARY_MX_AGUINALDO_PATH,
  SALARY_MX_FINIQUITO_PATH,
  SALARY_MX_LABOR_LOCALE,
  salaryMxAguinaldoFile,
  salaryMxFiniquitoFile,
} from "./pages/salary-mx-labor";
import { LEAN_ASSET_DIR, LEAN_PAGE_DIR } from "./paths";
import { writeGuidePages } from "./guides-build";
import { writeInHandPages } from "./in-hand-build";
import { buildPricingAssets } from "./pricing-build";
import { buildListScripts } from "./lists-build";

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
  return `/${LEAN_ASSET_DIR}/${file}`;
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
export async function buildCss(fonts: { inter: string; mono: string }): Promise<string> {
  const [{ compile }, { transform, browserslistToTargets }] = await Promise.all([
    import("@tailwindcss/node"),
    import("lightningcss"),
  ]);
  const source = await readFile(path.join(LEAN, "site.css"), "utf8");
  const compiler = await compile(source, { base: LEAN, onDependency: () => {} });
  const css = compiler
    .build([])
    .replaceAll("lean-font:inter", fonts.inter)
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

function bunBuild(): BunBuild {
  const bun = (globalThis as { Bun?: { build: BunBuild } }).Bun;
  if (!bun) throw new Error("scripts/lean-build.ts runs under Bun (bun scripts/lean-build.ts)");
  return bun.build;
}

async function buildScripts(publicDir: string): Promise<{ js: string; calc: string }> {
  const hints = Object.fromEntries(
    await Promise.all(
      ENABLED_LOCALES.filter((locale) => locale !== "en").map(async (locale) => [
        locale,
        (await loadMessages(locale, "site")).languageHint,
      ]),
    ),
  );
  const referral = Object.fromEntries(
    await Promise.all(
      ENABLED_LOCALES.map(async (locale) => [
        locale,
        (await loadMessages(locale, "common")).referral,
      ]),
    ),
  );
  const result = await bunBuild()({
    entrypoints: [path.join(LEAN, "client/a.ts"), path.join(LEAN, "client/calc.ts")],
    target: "browser",
    format: "esm",
    splitting: true,
    minify: true,
    naming: { entry: "[name].[hash].[ext]", chunk: "c.[hash].[ext]" },
    env: "NEXT_PUBLIC_*",
    define: {
      "process.env.NODE_ENV": JSON.stringify("production"),
      __LEAN_HINTS__: JSON.stringify(hints),
      __LEAN_REFERRAL__: JSON.stringify(referral),
    },
    tsconfig: path.join(process.cwd(), "tsconfig.json"),
  });
  if (!result.success) throw new AggregateError(result.logs, "lean scripts failed to build");
  const served: Record<string, string> = {};
  for (const output of result.outputs) {
    const file = path.basename(output.path);
    await writeFile(path.join(publicDir, LEAN_ASSET_DIR, file), await output.text());
    if (output.kind === "entry-point")
      served[file.split(".")[0] ?? file] = `/${LEAN_ASSET_DIR}/${file}`;
  }
  if (!served.a || !served.calc) throw new Error("lean scripts: missing entry output");
  return { js: served.a, calc: served.calc };
}

// The guide pages' own scripts (src/lean/client/example.ts, blog.ts, job-link.ts, and the net pay calculators'
// br-net.ts, es-net.ts and mx-net.ts, and mx-labor.ts for Mexico's finiquito and aguinaldo), built apart from the
// shared script so no chunk of theirs ever lands in a.js's imports.
async function buildGuideScripts(publicDir: string): Promise<GuideAssets> {
  const result = await bunBuild()({
    entrypoints: [
      "example",
      "blog",
      "job-link",
      "br-net",
      "br-labor",
      "es-net",
      "mx-net",
      "mx-labor",
    ].map((name) => path.join(LEAN, `client/${name}.ts`)),
    target: "browser",
    format: "esm",
    minify: true,
    naming: { entry: "[name].[hash].[ext]" },
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    tsconfig: path.join(process.cwd(), "tsconfig.json"),
  });
  if (!result.success) throw new AggregateError(result.logs, "lean guide scripts failed to build");
  const served: Record<string, string> = {};
  for (const output of result.outputs) {
    const file = path.basename(output.path);
    await writeFile(path.join(publicDir, LEAN_ASSET_DIR, file), await output.text());
    served[file.split(".")[0] ?? file] = `/${LEAN_ASSET_DIR}/${file}`;
  }
  const {
    example,
    blog,
    "job-link": jobLink,
    "br-net": brNet,
    "br-labor": brLabor,
    "es-net": esNet,
    "mx-net": mxNet,
    "mx-labor": mxLabor,
  } = served;
  if (!example || !blog || !jobLink || !brNet || !brLabor || !esNet || !mxNet || !mxLabor)
    throw new Error("lean guide scripts: missing entry output");
  return { example, blog, jobLink, brNet, brLabor, esNet, mxNet, mxLabor };
}

export async function buildAssets(publicDir: string): Promise<LeanAssets> {
  await mkdir(path.join(publicDir, LEAN_ASSET_DIR), { recursive: true });
  const [inter, mono] = await Promise.all(
    (["inter-latin-opsz", "geist-mono-latin"] as const).map(async (name) =>
      writeHashed(
        publicDir,
        name.charAt(0),
        "woff2",
        await readFile(path.join(LEAN, "fonts", `${name}.woff2`)),
      ),
    ),
  );
  if (!inter || !mono) throw new Error("lean fonts missing");
  const css = await writeHashed(publicDir, "s", "css", await buildCss({ inter, mono }));
  const read = await writeHashed(publicDir, "o-read", "svg", await ottoSvg("read"));
  // The lean 404 (src/lean/pages/not-found.tsx), as the App Router's not-found page draws him.
  const worried = await writeHashed(publicDir, "o-worried", "svg", await ottoSvg("worried"));
  // A resume example's closing panel (src/lean/pages/resume-examples.tsx).
  const point = await writeHashed(publicDir, "o-point", "svg", await ottoSvg("point"));
  const { js, calc } = await buildScripts(publicDir);
  const guides = await buildGuideScripts(publicDir);
  // The pricing page's script in each language and its drawings (src/lean/pricing-build.ts).
  const pricing = await buildPricingAssets(publicDir);
  // The hiring report's copy button and the hiring signals waitlist (src/lean/lists-build.ts).
  const lists = await buildListScripts(publicDir);
  const assets = {
    css,
    js,
    calc,
    font: inter,
    otto: { read, worried, point },
    guides,
    pricing,
    lists,
  };
  // The names for pages printed at request time (company pages): next.config.ts inlines this file.
  await writeFile(path.join(publicDir, LEAN_ASSET_MANIFEST), JSON.stringify(assets));
  return assets;
}

export type LeanPage = { locale: Locale; path: string; file: string };

// Every salary amount page in every language that publishes the salary calculator, and nothing for the rest:
// a language that doesn't publish it has no file, so its address is a 404. A language's monthly amounts
// (src/lib/pay/amounts.ts payAmountsFor), Brazil's 42-hour week guide and its salário líquido calculator are in
// their own language only.
export async function writeSalaryPages(
  publicDir: string,
  assets: LeanAssets,
  published: (locale: Locale, path: string) => Promise<boolean> = isPublished,
): Promise<LeanPage[]> {
  const pages: LeanPage[] = [];
  const write = async (
    locale: Locale,
    path_: string,
    file: string,
    html: () => Promise<string>,
  ) => {
    const target = path.join(publicDir, file);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, await html());
    pages.push({ locale, path: path_, file });
  };
  for (const locale of ENABLED_LOCALES) {
    for (const item of payAmountsFor(locale)) {
      const path_ = payAmountPath(item.slug);
      if (!(await published(locale, path_))) continue;
      await write(locale, path_, salaryAmountFile(locale, item), () =>
        renderSalaryAmount(locale, item, assets),
      );
    }
  }
  if (await published(SALARY_WEEK_LOCALE, SALARY_WEEK_PATH)) {
    await write(SALARY_WEEK_LOCALE, SALARY_WEEK_PATH, salaryWeekFile(), () =>
      renderSalaryWeek(assets),
    );
  }
  if (await published(SALARY_NET_LOCALE, SALARY_NET_PATH)) {
    await write(SALARY_NET_LOCALE, SALARY_NET_PATH, salaryNetFile(), () => renderSalaryNet(assets));
  }
  // Brazil's five labour calculators (rescisão, férias, hora extra, FGTS, 13º), in Portuguese alone.
  for (const kind of LABOR_KINDS) {
    const path_ = salaryLaborPath(kind);
    if (!(await published(SALARY_LABOR_LOCALE, path_))) continue;
    await write(SALARY_LABOR_LOCALE, path_, salaryLaborFile(kind), () =>
      renderSalaryLabor(kind, assets),
    );
  }
  // Spain's and Mexico's sueldo neto calculators, in Spanish alone.
  if (await published(SALARY_ES_NET_LOCALE, SALARY_ES_NET_PATH)) {
    await write(SALARY_ES_NET_LOCALE, SALARY_ES_NET_PATH, salaryEsNetFile(), () =>
      renderSalaryEsNet(assets),
    );
  }
  if (await published(SALARY_MX_NET_LOCALE, SALARY_MX_NET_PATH)) {
    await write(SALARY_MX_NET_LOCALE, SALARY_MX_NET_PATH, salaryMxNetFile(), () =>
      renderSalaryMxNet(assets),
    );
  }
  // Mexico's finiquito and aguinaldo calculators, in Spanish alone.
  if (await published(SALARY_MX_LABOR_LOCALE, SALARY_MX_FINIQUITO_PATH)) {
    await write(SALARY_MX_LABOR_LOCALE, SALARY_MX_FINIQUITO_PATH, salaryMxFiniquitoFile(), () =>
      renderSalaryMxFiniquito(assets),
    );
  }
  if (await published(SALARY_MX_LABOR_LOCALE, SALARY_MX_AGUINALDO_PATH)) {
    await write(SALARY_MX_LABOR_LOCALE, SALARY_MX_AGUINALDO_PATH, salaryMxAguinaldoFile(), () =>
      renderSalaryMxAguinaldo(assets),
    );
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
    // India's in-hand salary pages, English only (src/lean/in-hand-build.ts).
    ...(await writeInHandPages(publicDir, assets)),
  ];
  return { assets, pages, pageDir: path.join(publicDir, LEAN_PAGE_DIR) };
}
