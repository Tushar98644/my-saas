import coverage from "@/data/resume/font-coverage.json";
import type { PdfFontName } from "./fonts";

// Inclusive code point ranges, flattened: [start, end, start, end, ...]. `families` is what each family
// draws in every one of its faces, `drawable` what every format prints, fallbacks included.
function inRanges(ranges: readonly number[], codePoint: number): boolean {
  let low = 0;
  let high = ranges.length / 2 - 1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    const start = ranges[middle * 2]!;
    const end = ranges[middle * 2 + 1]!;
    if (codePoint < start) high = middle - 1;
    else if (codePoint > end) low = middle + 1;
    else return true;
  }
  return false;
}

export function isDrawable(codePoint: number): boolean {
  return inRanges(coverage.drawable, codePoint);
}

export function fontCovers(family: PdfFontName, text: string): boolean {
  const ranges = coverage.families[family];
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    if (code <= 0x20) continue;
    if (!inRanges(ranges, code)) return false;
  }
  return true;
}
