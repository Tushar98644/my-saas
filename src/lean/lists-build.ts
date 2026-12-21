// The job list pages' own scripts (docs/page-weight/REPORT.md 5, wave 7), written by build.ts into public/_l/a:
// the hiring report's citation copy button (client/copy.ts) and the hiring signals waitlist (client/waitlist.ts).
// Built apart from the shared script, so no chunk of theirs ever lands in a.js's imports.
import { writeFile } from "node:fs/promises";
import path from "node:path";
import type { ListAssets } from "./assets";
import { LEAN_ASSET_DIR } from "./paths";
import { servedAsset } from "./served";

const LEAN = path.join(process.cwd(), "src/lean");

type BunBuild = (options: Record<string, unknown>) => Promise<{
  success: boolean;
  logs: unknown[];
  outputs: { path: string; text(): Promise<string> }[];
}>;

export async function buildListScripts(publicDir: string): Promise<ListAssets> {
  const bun = (globalThis as { Bun?: { build: BunBuild } }).Bun;
  if (!bun) throw new Error("scripts/lean-build.ts runs under Bun (bun scripts/lean-build.ts)");
  const result = await bun.build({
    entrypoints: ["copy", "waitlist"].map((name) => path.join(LEAN, `client/${name}.ts`)),
    target: "browser",
    format: "esm",
    minify: true,
    naming: { entry: "[name].[hash].[ext]" },
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    tsconfig: path.join(process.cwd(), "tsconfig.json"),
  });
  if (!result.success) throw new AggregateError(result.logs, "lean list scripts failed to build");
  const served: Record<string, string> = {};
  for (const output of result.outputs) {
    const file = path.basename(output.path);
    await writeFile(path.join(publicDir, LEAN_ASSET_DIR, file), await output.text());
    served[file.split(".")[0] ?? file] = servedAsset(file);
  }
  const { copy, waitlist } = served;
  if (!copy || !waitlist) throw new Error("lean list scripts: missing entry output");
  return { copy, waitlist };
}
