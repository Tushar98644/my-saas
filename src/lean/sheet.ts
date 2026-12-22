// A finished lean page carries what it uses of the lean pages' sheet (./site.css) in its own HTML: 10 KB in place of a
// 17 KB file, one request fewer, nothing for the first paint to wait for, and an old page never misses its styles.
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { LeanAssets } from "./assets";
import { LEAN_ASSET_DIR } from "./paths";

const LINK = /<link rel="?stylesheet"?[^>]*>/;
const wordsOf = (text: string) => new Set(text.match(/-?[a-z_][\w-]*/gi));

// The sheet's classes a script may add to a page: every word in the scripts counts, so none is ever missed.
export function classesIn(sheet: string, scripts: string): string[] {
  const words = wordsOf(scripts);
  return classesOf(sheet).filter((name) => words.has(name));
}
const classesOf = (sheet: string) => [
  ...new Set([...sheet.matchAll(/\.(-?[a-z_][\w-]*)/gi)].map(([, name]) => name!)),
];

// Puts the styles into a page printed with `assets`.
export async function sheetInside(
  { css: address, scripted = [] }: LeanAssets,
  publicDir: string,
): Promise<(html: string) => string> {
  const { transform } = await import("lightningcss");
  const code = await readFile(path.join(publicDir, LEAN_ASSET_DIR, path.basename(address)));
  const classes = classesOf(code.toString()).filter((name) => !scripted.includes(name));
  // Most pages of a kind use the same classes.
  const made = new Map<string, string>();
  return (html) => {
    if (!LINK.test(html)) return html;
    const words = wordsOf(html);
    const unused = classes.filter((name) => !words.has(name));
    const key = unused.join();
    const style =
      made.get(key) ??
      transform({
        filename: "page.css",
        code,
        minify: true,
        unusedSymbols: unused,
      }).code.toString();
    made.set(key, style);
    return html.replace(LINK, () => `<style>${style}</style>`);
  };
}
