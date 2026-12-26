import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ATS_GUIDES, type AtsTranslation, GENERAL_ADVICE } from "@/content/ats";
import { COMPETITORS, type CompareFile, productsOf } from "@/content/compare";
import { LOCALES } from "@/i18n/config";
import { formatFor } from "@/i18n/intl";
import { competitorsIn } from "./index";

const read = (file: string): unknown => JSON.parse(readFileSync(`src/data/${file}.json`, "utf8"));

const shape = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(shape);
  if (typeof value !== "object" || value === null) return typeof value;
  return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, shape(child)]));
};

type Product = Pick<(typeof COMPETITORS)[number], "slug" | "rows" | "differences" | "extras"> & {
  sources: readonly { label: string }[];
};
const compared = ({ slug, rows, differences, extras, sources }: Product) => ({
  slug,
  words: shape({ rows, differences, extras, sources: sources.map(({ label }) => ({ label })) }),
});
const bySlug = (a: { slug: string }, b: { slug: string }) => a.slug.localeCompare(b.slug);

// A gap would read in English on a translated page, and tsc can't check JSON against JSON.
describe.each(LOCALES.filter((locale) => locale !== "en"))("%s guides", (locale) => {
  it("compares every product, row by row, with every figure filled in", async () => {
    const file = read(`compare/${locale}`) as CompareFile;
    const products = productsOf(file, formatFor(locale)).map(compared);
    expect(products.sort(bySlug)).toEqual(COMPETITORS.map(compared).sort(bySlug));
    expect(JSON.stringify(await competitorsIn(locale))).not.toMatch(/\{\w+[:}]/);
  });

  it("covers every hiring system, note by note", () => {
    const { intros, notes, general, screeningTip } = read(`ats/${locale}`) as AtsTranslation;
    expect(shape(general)).toEqual(shape(GENERAL_ADVICE));
    expect(screeningTip).toBeTruthy();
    expect(Object.keys(notes).sort()).toEqual(ATS_GUIDES.map(({ id }) => id).sort());
    for (const guide of ATS_GUIDES) {
      expect(shape(intros[guide.id])).toEqual({ what: "string", spot: "string" });
      const words = guide.notes.map(({ fact, todo, source: { label } }) => ({
        fact,
        todo,
        source: { label },
      }));
      expect(shape(notes[guide.id]), guide.id).toEqual(shape(words));
    }
  });
});

// A count with no words is filled with nothing, and the sentence still reads as finished.
it("gives every language the words for the same counts", () => {
  const counted = (locale: string) =>
    Object.keys((read(`compare/${locale}`) as CompareFile).counts).sort();
  const all = [...new Set(LOCALES.flatMap(counted))].sort();
  for (const locale of LOCALES) expect(counted(locale), locale).toEqual(all);
});

it("fills every figure in English", () => {
  expect(JSON.stringify(COMPETITORS)).not.toMatch(/\{\w+[:}]/);
});
