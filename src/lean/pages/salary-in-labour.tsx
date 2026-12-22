/** @jsxImportSource @/lean */
// India's gratuity, salary hike and leave encashment calculators as plain HTML, in English only
// (/salary-to-hourly-calculator/gratuity-calculator, -/salary-hike-calculator, -/leave-encashment-calculator), written
// to public/_l/p/en/salary by src/lean/build.ts beside the in-hand salary pages. The page prints its example
// with the same code the browser runs (src/features/salaries/lib/in-labour.ts inLabourResult, src/lean/client/in-labour.ts).
import { BRAND } from "@/config/brand";
import { SEO_PATHS } from "@/content/paths";
import {
  checkedOn,
  IN_COMMON as c,
  IN_HAND_HUB_PATH,
  IN_HAND_LINK,
  IN_LABOUR_CHECKED,
  IN_LABOUR_META,
  inLabourPath,
  lpaPath,
} from "@/features/salaries/lib/in-copy";
import {
  GRATUITY_RULES,
  IN_LABOUR_FORM_ID,
  IN_LABOUR_KINDS,
  IN_LABOUR_ROWS,
  inLabourResult,
  LEAVE_RULES,
  salaryHike,
  type InLabourKind,
} from "@/features/salaries/lib/in-labour";
import { inHand, LAKH, rupees } from "@/features/salaries/lib/in-tax";
import { fmt } from "@/i18n/fmt";
import { appUrl } from "@/lib/env";
import { freeToolJsonLd } from "@/lib/seo/json-ld";
import type { LeanAssets } from "../assets";
import {
  AMOUNT_ROUTE,
  each,
  renderCalculator,
  WideTable,
  worded,
  type FieldRule,
} from "./salary-parts";

// The forms' fields, filled in with the worked examples.
const FIELDS: Record<InLabourKind, FieldRule[]> = {
  gratuity: [
    { name: "w", value: "60,000" },
    { name: "y", type: "int", value: "20", max: 60 },
    { name: "m", type: "int", value: "7", max: 11 },
    { name: "c", type: "select", value: "covered", options: ["covered", "fixed", "other"] },
    { name: "r", value: "" },
  ],
  hike: [
    { name: "a", value: "12,00,000" },
    { name: "p", type: "select", value: "year", options: ["year", "month"] },
    { name: "h", type: "int", step: "any", value: "10", min: -100, max: 1000 },
    { name: "n", value: "" },
  ],
  leave: [
    { name: "w", value: "30,000" },
    { name: "d", type: "int", value: "320", max: 2000 },
    { name: "y", type: "int", value: "20", max: 60 },
    { name: "v", type: "select", value: "30", options: ["30", "26"] },
    { name: "e", type: "select", value: "private", options: ["private", "government"] },
    { name: "t", type: "select", value: "leaving", options: ["leaving", "service"] },
  ],
};

// The example's result, with some of its fields changed.
function exampleOf(kind: InLabourKind, changed: Record<string, string> = {}) {
  const typed = Object.fromEntries(FIELDS[kind].map(({ name, value = "" }) => [name, value]));
  const result = inLabourResult(kind, { ...typed, ...changed });
  if (!result) throw new Error(`India calculator ${kind}: the example has no result`);
  return result;
}

// The figures each page's sentences quote, worked out from its example.
const VALUES: Record<InLabourKind, () => Record<string, string | number>> = {
  gratuity: () => {
    const { cap, taxCap, monthDays, days } = GRATUITY_RULES;
    const [wage, years] = [60_000, 20];
    return {
      ...each(rupees, { cap, taxCap, wage, yearly: (wage / monthDays) * days }),
      ...{ years, months: 7, counted: years + 1 },
      gratuity: exampleOf("gratuity").rows.gratuity ?? "",
      otherFree: exampleOf("gratuity", { c: "other" }).rows.taxFree ?? "",
    };
  },
  hike: () => {
    const [from, next] = [12 * LAKH, 15 * LAKH];
    const { to, raise, other, handFrom, handTo } = salaryHike({ from, percent: 10 });
    const [before, after] = [handFrom ?? 0, handTo ?? 0];
    return {
      ...each(rupees, {
        ...{ from, next, to, raise, other },
        gap: next - from,
        handFrom: before,
        handTo: after,
        handRise: after - before,
        taxBefore: inHand(from).newRegime.tax,
        taxAfter: inHand(to).newRegime.tax,
      }),
      percent: salaryHike({ from, to: next }).percent,
    };
  },
  leave: () => {
    const { taxCap, oldTaxCap, daysPerYear, months } = LEAVE_RULES;
    const [wage, days, years] = [30_000, 320, 20];
    const at26 = exampleOf("leave", { v: "26" }).rows;
    return {
      ...exampleOf("leave").rows,
      ...{ days, years, credit: daysPerYear * years },
      ...each(rupees, { taxCap, oldTaxCap, wage, tenMonths: wage * months }),
      day26: at26.day ?? "",
      payout26: at26.payout ?? "",
      taxFree26: at26.taxFree ?? "",
    };
  },
};

// The row each answer comes down to.
const IN_LABOUR_MAIN: Record<InLabourKind, string> = {
  gratuity: "gratuity",
  hike: "to",
  leave: "payout",
};

export async function renderInLabour(kind: InLabourKind, assets: LeanAssets): Promise<string> {
  const path = inLabourPath(kind);
  const w = IN_LABOUR_META[kind];
  const example = exampleOf(kind);
  const values = { ...VALUES[kind](), checked: checkedOn(IN_LABOUR_CHECKED) };
  const app = { name: `${w.link} by ${BRAND.name}`, path, description: w.description };

  return renderCalculator({
    locale: "en",
    path,
    route: AMOUNT_ROUTE,
    assets,
    jsonLd: [freeToolJsonLd(app, appUrl(), "en")],
    script: assets.scripts.inLabour,
    words: { ...c, ...w },
    values,
    tool: "inHand",
    form: {
      id: IN_LABOUR_FORM_ID[kind],
      says: { e: c.empty },
      fields: worded(FIELDS[kind], w.form),
      name: w.h1,
      main: IN_LABOUR_MAIN[kind],
      labels: w.rows,
      rows: Object.fromEntries(IN_LABOUR_ROWS[kind].map((row) => [row, example.rows[row] ?? ""])),
      note: example.note,
    },
    sections: () => [
      <WideTable
        title={w.rulesTitle}
        head={w.rulesHead}
        rows={w.rules.map((row) => row.map((cell) => fmt(cell, values)))}
        text
      />,
    ],
    links: [
      ...IN_LABOUR_KINDS.filter((other) => other !== kind).map(
        (other) => [IN_LABOUR_META[other].slug, IN_LABOUR_META[other].link] as const,
      ),
      [IN_HAND_HUB_PATH, IN_HAND_LINK],
      ...(kind === "hike" ? [[lpaPath(12), c.lpa] as const] : []),
      [SEO_PATHS.salaryCalculator, c.hub],
    ],
  });
}
