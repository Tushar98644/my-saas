// Writes src/data/resume/font-coverage.json; re-run it after changing a font in public/fonts/pdf.
// A family covers a character only when every face does: a bold name must still print.

import { writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  PDF_FONT_FAMILIES,
  PDF_FONT_NAMES,
  type PdfFontName,
} from "../../src/features/resume/lib/pdf/fonts";

type FontkitFont = { characterSet: number[] };
const fontkit = createRequire(import.meta.url)("fontkit") as {
  openSync: (path: string) => FontkitFont;
};

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const OUT = join(ROOT, "src", "data", "resume", "font-coverage.json");

const PRINTABLE = /^[\p{L}\p{M}\p{N}\p{P}\p{S}\p{Zs}]$/u;

const intersect = (sets: Set<number>[]): Set<number> =>
  sets.reduce((all, set) => new Set([...all].filter((code) => set.has(code))));

function familyCoverage(name: PdfFontName): Set<number> {
  const family = PDF_FONT_FAMILIES[name];
  const faces = family.faces.map((face) => {
    const file = join(ROOT, "public", "fonts", "pdf", family.dir, face.file);
    return new Set(fontkit.openSync(file).characterSet);
  });
  return new Set(
    [...intersect(faces)].filter((code) => PRINTABLE.test(String.fromCodePoint(code))),
  );
}

function ranges(set: Set<number>): number[] {
  const codes = [...set].sort((a, b) => a - b);
  const out: number[] = [];
  for (const code of codes) {
    if (out.length > 0 && out[out.length - 1] === code - 1) out[out.length - 1] = code;
    else out.push(code, code);
  }
  return out;
}

async function main() {
  const coverage = new Map(PDF_FONT_NAMES.map((name) => [name, familyCoverage(name)]));
  const drawable = intersect(
    PDF_FONT_NAMES.map((name) => {
      const own = coverage.get(name)!;
      const fallback = PDF_FONT_FAMILIES[name].fallback;
      return fallback ? new Set([...own, ...coverage.get(fallback)!]) : own;
    }),
  );
  const data = {
    drawable: ranges(drawable),
    families: Object.fromEntries(PDF_FONT_NAMES.map((name) => [name, ranges(coverage.get(name)!)])),
  };
  await writeFile(OUT, `${JSON.stringify(data)}\n`);
  console.log(`Wrote ${OUT}: ${drawable.size} drawable characters`);
  for (const name of PDF_FONT_NAMES) console.log(`  ${name}: ${coverage.get(name)!.size}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
