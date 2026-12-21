// Builds the light pages (docs/light-pages.md): every view.tsx under src/app/[lang] becomes a script and a style sheet of
// its own in public/_l/a, and one bundle in generated/light that prints them all (./server.tsx, called by ./route.ts).
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { brotliCompressSync } from "node:zlib";
import { LEAN_ASSET_DIR } from "../paths";
import { servedAsset } from "../served";
import { clientParts } from "./graph";

const ROOT = process.cwd();
const SRC = path.join(ROOT, "src");
const APP = path.join(SRC, "app/[lang]");
const HERE = path.join(SRC, "lean/app");
const OUT = path.join(ROOT, "generated/light");
const ASSETS = path.join(ROOT, "public", LEAN_ASSET_DIR);
const FONT_DIRS = [path.join(SRC, "lean/fonts"), path.join(SRC, "components/site/fonts")];

type Output = {
  inputs: Record<string, { bytesInOutput: number }>;
  imports: { path: string; kind: string }[];
  entryPoint?: string;
};
type Built = {
  success: boolean;
  logs: unknown[];
  outputs: { path: string; kind: string; text(): Promise<string> }[];
  metafile: { outputs: Record<string, Output> };
};
type Script = { code: string; imports: string[]; lazy: string[] };
type Plugin = { name: string; setup(build: PluginBuild): void };
type PluginBuild = {
  onResolve(
    match: { filter: RegExp },
    found: (args: { path: string; importer: string }) => { path: string } | undefined,
  ): void;
  onLoad(match: { filter: RegExp }, load: () => { contents: string; loader: string }): void;
};

const shim = (name: string) => path.join(HERE, "shims", `${name}.ts`);
const preact = (file: string) => path.join(ROOT, "node_modules/preact", file);
const SHARED: Record<string, string> = {
  react: shim("react"),
  "react-dom": shim("react-dom"),
  "react-dom/client": shim("react-dom"),
  "react/jsx-runtime": preact("jsx-runtime/dist/jsxRuntime.module.js"),
  "react/jsx-dev-runtime": preact("jsx-runtime/dist/jsxRuntime.module.js"),
  "preact/compat": preact("compat/dist/compat.module.js"),
  "preact/hooks": preact("hooks/dist/hooks.module.js"),
  preact: preact("dist/preact.module.js"),
  "next/link": shim("next"),
  "next/navigation": shim("next"),
  "next/dynamic": shim("dynamic"),
};
const PRINTED: Record<string, string> = {
  ...SHARED,
  "next/root-params": shim("server"),
  "next/font/local": shim("fonts"),
  "next/font/google": shim("fonts"),
  "@/features/board/lib/first-jobs": shim("server"),
  "@/features/jobs/lib/companies/public-pages-load": shim("server"),
};

const swap = (table: Record<string, string>): Plugin => ({
  name: "light-pages",
  setup(build) {
    build.onResolve({ filter: /^[a-z@]/ }, ({ path: spec }) =>
      table[spec] ? { path: table[spec] } : undefined,
    );
    build.onResolve({ filter: /^server-only$/ }, () => ({ path: shim("nothing") }));
    // Each page's sheet is built below.
    build.onLoad({ filter: /\.css$/ }, () => ({ contents: "", loader: "js" }));
  },
});

async function bundle(options: Record<string, unknown>): Promise<Built> {
  const { Bun: bun } = globalThis as unknown as {
    Bun: { build(options: Record<string, unknown>): Promise<Built> };
  };
  const built = await bun.build({
    format: "esm",
    splitting: true,
    metafile: true,
    tsconfig: path.join(ROOT, "tsconfig.json"),
    throw: false,
    ...options,
  });
  if (!built.success) throw new AggregateError(built.logs, "light pages: a bundle failed");
  return built;
}

const hashOf = (content: string | Uint8Array) =>
  createHash("sha256").update(content).digest("hex").slice(0, 8);

async function hashed(name: string, ext: string, content: string | Uint8Array): Promise<string> {
  const file = `${name}.${hashOf(content)}.${ext}`;
  await writeFile(path.join(ASSETS, file), content);
  return servedAsset(file);
}

export type PageFiles = { name: string; view: string; layouts: string[] };

// Every light page: a folder with a view.tsx, inside the layouts above it.
export function lightPages(): PageFiles[] {
  return readdirSync(APP, { recursive: true, encoding: "utf8" })
    .filter((file) => path.basename(file) === "view.tsx")
    .sort()
    .map((file) => {
      const name = path.dirname(file);
      const layouts: string[] = [];
      for (let dir = name; ; dir = path.dirname(dir)) {
        const layout = path.join(APP, dir, "layout.tsx");
        if (existsSync(layout)) layouts.unshift(layout);
        if (dir === ".") break;
      }
      return { name, view: path.join(APP, file), layouts };
    });
}

// Everything a page's script starts with, and with `lazy` all it can ever load.
function reach(scripts: Map<string, Script>, entry: string, lazy = false): Set<string> {
  const seen = new Set<string>();
  const go = (file: string) => {
    const script = scripts.get(file);
    if (!script || seen.has(file)) return;
    seen.add(file);
    script.imports.forEach(go);
    if (lazy) script.lazy.forEach(go);
  };
  go(entry);
  return seen;
}

async function fontAddresses(): Promise<Map<string, string>> {
  const files = FONT_DIRS.flatMap((dir) =>
    readdirSync(dir)
      .filter((file) => file.endsWith(".woff2"))
      .map((file) => path.join(dir, file)),
  );
  return new Map(
    await Promise.all(
      files.map(async (file) => {
        const name = path.basename(file, ".woff2");
        return [name, await hashed(name, "woff2", await readFile(file))] as const;
      }),
    ),
  );
}

// The site's own sheets, kept to the classes named in the files a page is made of.
async function sheets(fonts: Map<string, string>) {
  const [{ compile }, { Scanner }, { transform, browserslistToTargets }] = await Promise.all([
    import("@tailwindcss/node"),
    import("@tailwindcss/oxide"),
    import("lightningcss"),
  ]);
  const read = (file: string) => readFile(path.join(SRC, file), "utf8");
  const site = (await read("components/site/site.css")).replace(/@reference[^;]*;/g, "");
  const source = `${await read("app/globals.css")}\n${site}\n${await read("lean/app/fonts.css")}`;
  // A library's own sheet, named by the part that needs it, such as the map's.
  const library = /^import ["']((?!\.|@\/)[^"']+\.css)["'];/gm;
  // Less the parts of the map's that the site has its own of, or none: 2 KB in place of 10.
  const unused =
    /geolocate|fullscreen|terrain|globe|compass|zoom-(in|out)|ctrl-(group|scale|logo)|cooperative|marker|boxzoom|user-/;
  const kept = (sheet: string) =>
    sheet.replace(/([^{}]+)(\{[^{}]*\})/g, (_, who: string, looks: string) => {
      const names = who.split(",").filter((name) => !unused.test(name));
      return names.length ? names.join(",") + looks : "";
    });
  // Our own rules and movements stay only where the page's files (Lenis: its library) or its other rules name them.
  const named = (of: RegExp) => [...new Set([...source.matchAll(of)].map(([, name]) => name!))];
  // shims/fonts.ts names the f--font ones.
  const classes = named(/\.([a-z][\w-]*)/g).filter((name) => !name.startsWith("f--"));
  const movements = named(/@keyframes ([\w-]+)/g);
  const targets = browserslistToTargets(["chrome 111", "safari 16.4", "firefox 128"]);
  return async (files: Iterable<string>) => {
    const compiler = await compile(source, {
      base: path.join(SRC, "app"),
      onDependency: () => {},
    });
    const scanner = new Scanner({});
    const texts = [...files].map((file) => ({
      content: readFileSync(file, "utf8"),
      extension: path.extname(file).slice(1),
    }));
    const names = scanner.scanFiles(texts);
    const added = texts.flatMap(({ content }) =>
      [...content.matchAll(library)].map(([, spec]) =>
        kept(readFileSync(path.join(ROOT, "node_modules", spec!), "utf8")),
      ),
    );
    const text = texts.map(({ content }) => content).join("\n");
    const css = compiler
      .build(names)
      .replace(/lean-font:([\w-]+)/g, (_, name: string) => fonts.get(name) ?? "missing-font");
    // Unlayered and first, as Next.js links it: the page's own rules for the same parts come after.
    const { code } = transform({
      filename: "light.css",
      code: Buffer.from([...added, css].join("\n")),
      minify: true,
      targets,
      unusedSymbols: [
        ...classes.filter((name) => !text.includes(name.replace(/^lenis-.*/, "lenis"))),
        ...movements.filter(
          (name) => css.split(name).length === css.split(`@keyframes ${name}`).length,
        ),
      ],
    });
    return code;
  };
}

const quoted = JSON.stringify;
const relative = (file: string) => path.relative(SRC, file);
const isSource = (file: string) => /^src\/.*\.tsx?$/.test(file);

// `dev`: for next dev, where the board asks this server alone and signing in can be tried without email.
export async function buildLight(
  dev = false,
): Promise<{ name: string; js: number; css: number }[]> {
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  await mkdir(ASSETS, { recursive: true });
  const define = {
    "process.env.NODE_ENV": quoted(dev ? "development" : "production"),
    "process.env.PICTURES_URL": quoted(process.env.PICTURES_URL ?? ""),
  };

  const pages = lightPages().map((page, index) => {
    const { parts, server } = clientParts([page.view, ...page.layouts], (spec) => spec in PRINTED);
    return { ...page, id: `p${index}`, parts: [...parts], server };
  });

  // The browser's half.
  for (const { id, parts } of pages) {
    const imports = parts.map(([file], i) => `import * as c${i} from ${quoted(file)};`);
    const table = parts.flatMap(([file, names], i) =>
      [...names].map((name) => `${quoted(`${relative(file)}#${name}`)}: c${i}[${quoted(name)}]`),
    );
    await writeFile(
      path.join(OUT, `${id}.ts`),
      `${imports.join("\n")}\nimport { start } from "@/lean/app/client";\nstart({ ${table.join(",\n")} });\n`,
    );
  }
  const client = await bundle({
    entrypoints: pages.map(({ id }) => path.join(OUT, `${id}.ts`)),
    target: "browser",
    minify: true,
    // Small files join one that more pages load: a fifth to a half fewer requests for 1 KB.
    minChunkSize: 8192,
    naming: { entry: "[name].[hash].[ext]", chunk: "c.[hash].[ext]" },
    env: "NEXT_PUBLIC_*",
    define: { ...define, "process.env": "{}" },
    plugins: [swap(SHARED)],
  });
  const outputs = Object.fromEntries(
    Object.entries(client.metafile.outputs).map(([file, output]) => [
      path.basename(file),
      {
        ...output,
        imports: output.imports.map((one) => ({ ...one, path: path.basename(one.path) })),
      },
    ]),
  );
  const scripts = new Map<string, Script>();
  for (const output of client.outputs) {
    const file = path.basename(output.path);
    const to = (kind: string) =>
      outputs[file]!.imports.filter((one) => one.kind === kind).map((one) => one.path);
    const [imports, lazy] = [to("import-statement"), to("dynamic-import")];
    scripts.set(file, { code: await output.text(), imports, lazy });
  }
  const named = (files: Iterable<string>, id: string) =>
    [...files].find((file) => file.startsWith(`${id}.`))!;
  for (const [file, { code }] of scripts) await writeFile(path.join(ASSETS, file), code);

  const fonts = await fontAddresses();
  const sheetOf = await sheets(fonts);
  const sizes: { name: string; js: number; css: number }[] = [];
  for (const { id, name, view, layouts, parts, server } of pages) {
    const entry = named(scripts.keys(), id);
    const first = reach(scripts, entry);
    const used = new Set(server);
    for (const file of reach(scripts, entry, true))
      for (const input of Object.keys(outputs[file]!.inputs))
        if (isSource(input)) used.add(path.join(ROOT, input));
    // Pages that read the ready answers do so as they open (board/components/data/ask.ts).
    const asks = [...first].some((file) =>
      Object.keys(outputs[file]!.inputs).some((input) => input.endsWith("components/data/ask.ts")),
    );
    const css = await sheetOf(used);
    const assets = {
      css: await hashed(id, "css", css),
      js: servedAsset(entry),
      font: fonts.get("geist-latin"),
      title: fonts.get("newsreader-latin"),
    };
    const small = (text: string | Uint8Array) => brotliCompressSync(text).length;
    sizes.push({
      name,
      js: [...first].reduce((sum, file) => sum + small(scripts.get(file)!.code), 0),
      css: small(css),
    });
    const modules = parts.map(([file], i) => `import * as c${i} from ${quoted(file)};`);
    await writeFile(
      path.join(OUT, `${id}.server.ts`),
      [
        `import * as view from ${quoted(view)};`,
        ...layouts.map((file, i) => `import * as l${i} from ${quoted(file)};`),
        ...modules,
        `export default { view, layouts: [${layouts.map((_, i) => `l${i}`).join(", ")}],`,
        `accents: ${quoted([fonts.get("geist-latin-more"), fonts.get("newsreader-latin-more")])},`,
        `assets: ${quoted(assets)}, chunks: ${quoted([...first].filter((file) => file !== entry).map(servedAsset))},`,
        `asks: ${asks && !dev},`,
        `modules: { ${parts.map(([file], i) => `${quoted(relative(file))}: c${i}`).join(", ")} } };`,
      ].join("\n"),
    );
  }

  // The ones src/app/[lang]/[page]/route.ts serves: a folder deep, with no route of their own.
  const plain = Object.fromEntries(
    pages
      .filter(({ name, view }) => {
        const alone = !existsSync(path.join(path.dirname(view), "route.ts"));
        return alone && name.split("/").length === 2;
      })
      .map(({ name }) => [path.basename(name), name]),
  );
  // The site's half: prints any of them.
  await writeFile(
    path.join(OUT, "server.ts"),
    [
      `import { printPage } from "@/lean/app/server";`,
      `const pages = { ${pages.map(({ name, id }) => `${quoted(name)}: () => import("./${id}.server")`).join(", ")} };`,
      `export const plainPages = ${quoted(plain)};`,
      `export const print = async (name, request) => printPage((await pages[name]()).default, request);`,
    ].join("\n"),
  );
  await bundle({
    entrypoints: [path.join(OUT, "server.ts")],
    outdir: OUT,
    target: "node",
    naming: { entry: "[name].js", chunk: "s.[hash].js" },
    define,
    plugins: [swap(PRINTED)],
  });
  await Promise.all(
    readdirSync(OUT).map(async (name) => {
      const file = path.join(OUT, name);
      if (name.endsWith(".ts")) return rm(file);
      // Next.js reads this bundle as one of the site's own modules, where the mark may only open a file.
      const text = await readFile(file, "utf8");
      return writeFile(file, text.replace(/^\s*["']use client["'];?$/gm, ""));
    }),
  );
  return sizes;
}
