// India's in-hand salary pages (src/lean/pages/salary-lpa.tsx), written by build.ts into public/_l/p/en/salary beside
// the pay amount pages, with the hub calculator's own script (client/in-hand.ts) in public/_l/a. Built apart from
// the shared script, so no chunk of its ever lands in a.js's imports. English only: a language other than English
// has no file, so its address is a 404.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Locale } from "@/i18n/config";
import { isPublished } from "@/i18n/publish";
import { IN_HAND_HUB_PATH, lpaPath } from "@/lib/pay/in-copy";
import { IN_LPAS } from "@/lib/pay/in-tax";
import type { LeanAssets } from "./assets";
import type { LeanPage } from "./build";
import { inHandHubFile, lpaFile, renderInHandHub, renderLpaPage } from "./pages/salary-lpa";
import { LEAN_ASSET_DIR } from "./paths";

type BunBuild = (options: Record<string, unknown>) => Promise<{
  success: boolean;
  logs: unknown[];
  outputs: { path: string; text(): Promise<string> }[];
}>;

export async function buildInHandScript(publicDir: string): Promise<string> {
  const bun = (globalThis as { Bun?: { build: BunBuild } }).Bun;
  if (!bun) throw new Error("scripts/lean-build.ts runs under Bun (bun scripts/lean-build.ts)");
  const result = await bun.build({
    entrypoints: [path.join(process.cwd(), "src/lean/client/in-hand.ts")],
    target: "browser",
    format: "esm",
    minify: true,
    naming: { entry: "[name].[hash].[ext]" },
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    tsconfig: path.join(process.cwd(), "tsconfig.json"),
  });
  const output = result.outputs[0];
  if (!result.success || !output) throw new AggregateError(result.logs, "in-hand script failed");
  const file = path.basename(output.path);
  await writeFile(path.join(publicDir, LEAN_ASSET_DIR, file), await output.text());
  return `/${LEAN_ASSET_DIR}/${file}`;
}

export async function writeInHandPages(
  publicDir: string,
  assets: LeanAssets,
  published: (locale: Locale, path: string) => Promise<boolean> = isPublished,
  script?: string,
): Promise<LeanPage[]> {
  if (!(await published("en", IN_HAND_HUB_PATH))) return [];
  const pages: LeanPage[] = [];
  const write = async (path_: string, file: string, html: string) => {
    const target = path.join(publicDir, file);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, html);
    pages.push({ locale: "en", path: path_, file });
  };
  const js = script ?? (await buildInHandScript(publicDir));
  await write(IN_HAND_HUB_PATH, inHandHubFile(), await renderInHandHub(assets, js));
  for (const lpa of IN_LPAS) {
    await write(lpaPath(lpa), lpaFile(lpa), await renderLpaPage(lpa, assets));
  }
  return pages;
}
