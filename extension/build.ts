import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import { edgeManifest, manifest, ORIGINS, type BuildTarget } from "./manifest";

type BuildOutput = { path: string; size: number };
type BunBuild = (options: Record<string, unknown>) => Promise<{
  success: boolean;
  logs: unknown[];
  outputs: BuildOutput[];
}>;
const bunBuild = (globalThis as unknown as { Bun: { build: BunBuild } }).Bun.build;

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const VERSION = (
  JSON.parse(readFileSync(path.join(ROOT, "version.json"), "utf8")) as { version: string }
).version;
const ENTRIES = ["background", "content", "bridge", "scout", "permission"].map((name) =>
  path.join(ROOT, "src", `${name}.ts`),
);

function originFor(target: BuildTarget): string {
  const asked = process.env.OTTO_DEV_ORIGIN?.trim();
  if (target !== "dev" || !asked) return ORIGINS[target];
  if (!/^http:\/\/localhost:\d{2,5}$/.test(asked)) {
    throw new Error("OTTO_DEV_ORIGIN must look like http://localhost:3314");
  }
  return asked;
}

async function build(target: BuildTarget): Promise<string> {
  const out = path.join(ROOT, "dist", target);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const result = await bunBuild({
    entrypoints: ENTRIES,
    outdir: out,
    target: "browser",
    format: "iife",
    minify: target === "prod",
    sourcemap: target === "dev" ? "inline" : "none",
    define: {
      __OTTO_ORIGIN__: JSON.stringify(originFor(target)),
      __OTTO_DEV__: JSON.stringify(target === "dev"),
      "process.env.NODE_ENV": JSON.stringify(target === "prod" ? "production" : "development"),
    },
  });
  if (!result.success) {
    for (const message of result.logs) console.error(message);
    throw new Error(`extension build (${target}) failed`);
  }
  writeFileSync(
    path.join(out, "manifest.json"),
    `${JSON.stringify(manifest(target, VERSION, originFor(target)), null, 2)}\n`,
  );
  writeFileSync(path.join(out, "permission.html"), PERMISSION_HTML);
  cpSync(path.join(ROOT, "_locales"), path.join(out, "_locales"), { recursive: true });
  cpSync(path.join(ROOT, "store", "icons"), path.join(out, "icons"), {
    recursive: true,
    filter: (file) => !file.endsWith("-store.png") && !file.includes("promo"),
  });
  const sizes = result.outputs.map(
    (file) => `${path.basename(file.path)} ${(file.size / 1024).toFixed(1)} KB`,
  );
  console.log(`${target}: ${out} (${sizes.join(", ")})`);
  return out;
}

const PERMISSION_HTML = `<!doctype html>
<html><head><meta charset="utf-8"><title>Otto</title><style>
body{margin:0;font:14px/1.5 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#12241d;background:#fbfcfa}
main{max-width:380px;margin:0 auto;padding:28px 24px;display:flex;flex-direction:column;gap:14px}
img{width:48px;height:48px}h1{font-size:19px;line-height:1.3;margin:0}p{margin:0;color:#475850}
button{font:inherit;font-weight:600;color:#fff;background:#0e3b2e;border:0;border-radius:999px;padding:11px 18px;cursor:pointer}
button:hover{background:#165140}button:disabled{opacity:.6;cursor:default}#status{color:#12241d;font-weight:500}
</style></head><body><main>
<img src="icons/48.png" alt=""><h1 id="title"></h1><p id="body"></p><button id="allow" type="button"></button><p id="ask"></p><p id="status" role="status"></p>
</main><script src="permission.js"></script></body></html>
`;

type Store = "chrome" | "edge";

async function zip(dir: string, store: Store): Promise<void> {
  const archive = new JSZip();
  const files = readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)))
    .sort();
  for (const file of files) {
    const content = readFileSync(path.join(dir, file));
    archive.file(
      file,
      store === "edge" && file === "manifest.json"
        ? `${JSON.stringify(edgeManifest(JSON.parse(content.toString("utf8")) as object), null, 2)}\n`
        : content,
    );
  }
  const bytes = await archive.generateAsync({ type: "uint8array", compression: "DEFLATE" });
  const name = path.join(ROOT, "dist", `otto-for-${store}-${VERSION}.zip`);
  writeFileSync(name, bytes);
  console.log(`zip: ${name} (${(bytes.length / 1024).toFixed(1)} KB)`);
}

const asked = process.argv[2];
const targets: BuildTarget[] = asked === "dev" || asked === "prod" ? [asked] : ["dev", "prod"];
for (const target of targets) {
  const dir = await build(target);
  if (target === "prod") {
    await zip(dir, "chrome");
    await zip(dir, "edge");
  }
}
