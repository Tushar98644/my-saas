// India's in-hand salary pages (src/lean/pages/salary-lpa.tsx) and its gratuity, salary hike and leave encashment
// calculators (src/lean/pages/salary-in-labour.tsx), written by build.ts into public/_l/p/en/salary beside the pay
// amount pages, with their own scripts (client/in-hand.ts, client/in-labour.ts) in public/_l/a. Built apart from
// the shared script, so no chunk of theirs ever lands in a.js's imports. English only: a language other than
// English has no file, so its address is a 404.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Locale } from "@/i18n/config";
import { isPublished } from "@/i18n/publish";
import { IN_HAND_HUB_PATH, inLabourPath, lpaPath } from "@/lib/pay/in-copy";
import { IN_LABOUR_KINDS } from "@/lib/pay/in-labour";
import { IN_LPAS } from "@/lib/pay/in-tax";
import type { LeanAssets } from "./assets";
import type { LeanPage } from "./build";
import { inLabourFile, renderInLabour } from "./pages/salary-in-labour";
import { inHandHubFile, lpaFile, renderInHandHub, renderLpaPage } from "./pages/salary-lpa";
import { LEAN_ASSET_DIR } from "./paths";
import { servedAsset } from "./served";

type BunBuild = (options: Record<string, unknown>) => Promise<{
  success: boolean;
  logs: unknown[];
  outputs: { path: string; text(): Promise<string> }[];
}>;

export type InHandScripts = { inHand: string; inLabour: string };

export async function buildInHandScripts(publicDir: string): Promise<InHandScripts> {
  const bun = (globalThis as { Bun?: { build: BunBuild } }).Bun;
  if (!bun) throw new Error("scripts/lean-build.ts runs under Bun (bun scripts/lean-build.ts)");
  const result = await bun.build({
    entrypoints: ["in-hand", "in-labour"].map((name) =>
      path.join(process.cwd(), `src/lean/client/${name}.ts`),
    ),
    target: "browser",
    format: "esm",
    minify: true,
    naming: { entry: "[name].[hash].[ext]" },
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    tsconfig: path.join(process.cwd(), "tsconfig.json"),
  });
  if (!result.success) throw new AggregateError(result.logs, "in-hand scripts failed");
  const served: Record<string, string> = {};
  for (const output of result.outputs) {
    const file = path.basename(output.path);
    await writeFile(path.join(publicDir, LEAN_ASSET_DIR, file), await output.text());
    served[file.split(".")[0] ?? file] = servedAsset(file);
  }
  const { "in-hand": inHand, "in-labour": inLabour } = served;
  if (!inHand || !inLabour) throw new Error("in-hand scripts: missing entry output");
  return { inHand, inLabour };
}

export async function writeInHandPages(
  publicDir: string,
  assets: LeanAssets,
  published: (locale: Locale, path: string) => Promise<boolean> = isPublished,
  scripts?: InHandScripts,
): Promise<LeanPage[]> {
  if (!(await published("en", IN_HAND_HUB_PATH))) return [];
  const pages: LeanPage[] = [];
  const write = async (path_: string, file: string, html: string) => {
    const target = path.join(publicDir, file);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, html);
    pages.push({ locale: "en", path: path_, file });
  };
  const js = scripts ?? (await buildInHandScripts(publicDir));
  await write(IN_HAND_HUB_PATH, inHandHubFile(), await renderInHandHub(assets, js.inHand));
  for (const lpa of IN_LPAS) {
    await write(lpaPath(lpa), lpaFile(lpa), await renderLpaPage(lpa, assets));
  }
  // The gratuity, salary hike and leave encashment calculators.
  for (const kind of IN_LABOUR_KINDS) {
    await write(
      inLabourPath(kind),
      inLabourFile(kind),
      await renderInLabour(kind, assets, js.inLabour),
    );
  }
  return pages;
}
