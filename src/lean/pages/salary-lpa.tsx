/** @jsxImportSource @/lean */
// India's in-hand salary pages as plain HTML, in English only: one per CTC (/salary-to-hourly-calculator/
// 12-lpa-in-hand-salary) and the hub with its calculator (/salary-to-hourly-calculator/in-hand-salary-calculator),
// written to public/_l/p/en/salary by src/lean/build.ts beside the pay amount pages. The sums and their
// sources are src/features/salaries/lib/in-tax.ts; the words and addresses src/features/salaries/lib/in-copy.ts.
import { toolFrame } from "@/components/site/tool-frame";
import { BRAND } from "@/config/brand";
import { appUrl } from "@/lib/env";
import {
  IN_BASIS,
  IN_CHECKED,
  IN_HAND_HUB_PATH,
  IN_HUB_META,
  IN_SOURCES,
  lpaMeta,
  lpaName,
  lpaPath,
} from "@/features/salaries/lib/in-copy";
import {
  IN_LPAS,
  IN_RULES,
  IN_TAX_YEAR,
  inHand,
  LAKH,
  lpaSlug,
  nearbyLpas,
  rupees,
  type InHand,
} from "@/features/salaries/lib/in-tax";
import { freeToolJsonLd } from "@/lib/seo/json-ld";
import type { LeanAssets } from "../assets";
import { AMOUNT_ROUTE, Questions, renderPayPage, SourceList, Steps } from "./salary-parts";
import { Fragment, type Html } from "../jsx-runtime";
import { MoreTools, ToolArt, ToolBack } from "../tool-parts";

const LOCALE = "en" as const;
const CHECKED = new Date(`${IN_CHECKED}T00:00:00Z`).toLocaleDateString("en-IN", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const UPDATED = `Rules for FY ${IN_TAX_YEAR} (tax year ${IN_TAX_YEAR}), checked ${CHECKED}.`;
const OLD_NOTE =
  "The old regime here claims only your EPF under section 123 (the old 80C): no HRA, home loan or other savings. With those, it can come out ahead.";

// The pages' words, in one place (English only).
const W = {
  sources: "Sources",
  eyebrow: "In hand salary, India",
  h1: (name: string) => `${name} in hand salary`,
  basis: (month: string) => `${IN_BASIS} EPF on your full basic instead: ${month} a month.`,
  breakdown: "Breakdown, new regime",
  regimes: "New or old regime",
  new: "New",
  old: "Old",
  taxable: "Taxable income",
  taxYear: "Income tax a year",
  monthRow: "In hand a month",
  how: "How it is worked out",
  questions: "Questions",
  nearby: "Nearby amounts",
  ownCtc: "Work out your own CTC in the in hand salary calculator",
  all: "All amounts and the calculator",
  hubEyebrow: "Free tool, India",
  hubTitle: "In hand salary calculator",
  hubLead: `Enter your CTC to see your monthly in hand salary after EPF, professional tax and income tax, under the new and old tax regime for FY ${IN_TAX_YEAR}.`,
  ctcLabel: "CTC a year (₹ or lakhs)",
  pfLabel: "EPF on",
  ptLabel: "Professional tax a year",
  ceiling: `${rupees(IN_RULES.pfWageCeiling)} ceiling`,
  fullBasic: "Full basic",
  result: "Your in hand salary",
  empty: "Enter your CTC to see your in hand salary.",
  table: "In hand salary by CTC",
  ctc: "CTC",
  newRegime: "New regime",
  oldRegime: "Old regime",
  basicCol: "EPF on full basic",
};

function Sources(): Html {
  return (
    <section class="f n">
      <h2>{W.sources}</h2>
      <SourceList sources={IN_SOURCES} />
      <p>{UPDATED}</p>
    </section>
  );
}

function Breakdown({ pay }: { pay: InHand }): Html {
  const tax = pay.newRegime;
  const rows: [string, number][] = [
    ["CTC a year", pay.ctc],
    [`Basic pay (${IN_RULES.basicShare * 100}% of CTC)`, pay.basic],
    ["Employer EPF (inside CTC)", pay.employerPf],
    ["Gross salary", pay.gross],
    ["Your EPF (12%)", pay.employeePf],
    ["Professional tax", pay.professionalTax],
    ["Standard deduction", IN_RULES.newRegime.standardDeduction],
    ["Taxable income", tax.taxable],
    ["Tax on the slabs", tax.slabTax],
    [
      tax.rebate && tax.taxable > IN_RULES.newRegime.rebateLimit
        ? "Marginal relief (section 156)"
        : "Rebate (section 156)",
      tax.rebate,
    ],
    ["Cess (4%)", tax.cess],
    ["Income tax a year", tax.tax],
    ["In hand a year", pay.year],
    ["In hand a month", pay.month],
  ];
  return (
    <dl class="pl">
      {rows.map(([label, value]) => (
        <Fragment>
          <dt>{label}</dt>
          <dd>{rupees(value)}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

export async function renderLpaPage(lpa: number, assets: LeanAssets): Promise<string> {
  const name = lpaName(lpa);
  const meta = lpaMeta(lpa);
  const pay = meta.pay;
  const basicPf = inHand(lpa * LAKH, { pf: "basic" });
  const tax = pay.newRegime;
  const month = rupees(pay.month);
  const gap = pay.month - pay.oldMonth;
  const taxLine =
    tax.tax === 0
      ? `No, not under the new regime. Taxable income is ${rupees(tax.taxable)}, and the section 156 rebate (the old 87A) cancels all tax up to ${rupees(IN_RULES.newRegime.rebateLimit)} of taxable income.`
      : `Yes: ${rupees(tax.tax)} a year (${rupees(tax.tax / 12)} a month) under the new regime, 4% cess included, on a taxable income of ${rupees(tax.taxable)}.`;
  const faq = [
    {
      question: `How much is ${name} a month before deductions?`,
      answer: `${rupees(pay.ctc / 12)} a month: ${rupees(pay.ctc)} divided by 12. Your payslip shows less, because the employer's EPF is part of the CTC, and your EPF, professional tax and income tax come off.`,
    },
    { question: `Do I pay income tax on ${name}?`, answer: taxLine },
    {
      question: `Is the old tax regime better for ${name}?`,
      answer:
        gap >= 0
          ? `Not with EPF alone: the old regime leaves ${rupees(pay.oldMonth)} a month, ${rupees(gap)} less than the new one. It can come out ahead only with large deductions such as HRA or a home loan.`
          : `Here it is: the old regime leaves ${rupees(pay.oldMonth)} a month, ${rupees(-gap)} more than the new one.`,
    },
    {
      question: "What if my employer takes EPF on my full basic?",
      answer: `Then you pay ${rupees(basicPf.employeePf / 12)} a month into EPF instead of ${rupees(pay.employeePf / 12)}, and keep ${rupees(basicPf.month)} a month in hand. The extra EPF is still yours, saved in your EPF account.`,
    },
  ];
  const steps = [
    `Basic pay: ${IN_RULES.basicShare * 100}% of ${rupees(pay.ctc)} is ${rupees(pay.basic)} a year, ${rupees(pay.basic / 12)} a month.`,
    `EPF: 12% of basic, counted up to the ${rupees(IN_RULES.pfWageCeiling)} monthly wage ceiling, is ${rupees(pay.employeePf / 12)} a month from you and the same from your employer. The employer's share is inside your CTC, so your gross salary is ${rupees(pay.gross)}.`,
    `Taxable income: gross salary less the ${rupees(IN_RULES.newRegime.standardDeduction)} standard deduction is ${rupees(tax.taxable)}. The new regime allows no deduction for EPF or professional tax.`,
    `Income tax: the slabs give ${rupees(tax.slabTax)}, the section 156 rebate takes off ${rupees(tax.rebate)}, and 4% cess on the rest makes ${rupees(tax.tax)}.`,
    `In hand: gross salary less your EPF, ${rupees(pay.professionalTax)} professional tax and income tax is ${rupees(pay.year)} a year, ${month} a month.`,
  ];

  const main = () => (
    <Fragment>
      <header class="h">
        <p>{W.eyebrow}</p>
        <h1>{W.h1(name)}</h1>
        <p>{meta.answer}</p>
        <p>{W.basis(rupees(basicPf.month))}</p>
      </header>
      <div class="w">
        <section class="f g1">
          <div>
            <h2>{W.breakdown}</h2>
            <Breakdown pay={pay} />
          </div>
          <div>
            <h2>{W.regimes}</h2>
            <table>
              <tr>
                <th>{name}</th>
                <th>{W.new}</th>
                <th>{W.old}</th>
              </tr>
              <tr>
                <td>{W.taxable}</td>
                <td>{rupees(tax.taxable)}</td>
                <td>{rupees(pay.oldRegime.taxable)}</td>
              </tr>
              <tr>
                <td>{W.taxYear}</td>
                <td>{rupees(tax.tax)}</td>
                <td>{rupees(pay.oldRegime.tax)}</td>
              </tr>
              <tr>
                <td>{W.monthRow}</td>
                <td>{month}</td>
                <td>{rupees(pay.oldMonth)}</td>
              </tr>
            </table>
            <p>{OLD_NOTE}</p>
          </div>
        </section>
        <hr />
        <Steps title={W.how} items={steps}>
          <p>
            <a href={IN_HAND_HUB_PATH}>{W.ownCtc}</a>
          </p>
        </Steps>
        <hr />
        <Questions title={W.questions} items={faq} />
        <hr />
        <section class="f n">
          <h2>{W.nearby}</h2>
          <ul>
            {nearbyLpas(lpa).map((other) => (
              <li>
                <a href={lpaSlug(other)}>{W.h1(lpaName(other))}</a>
              </li>
            ))}
          </ul>
          <p>
            <a href={IN_HAND_HUB_PATH}>{W.all}</a>
          </p>
        </section>
        <hr />
        <Sources />
        <hr />
      </div>
    </Fragment>
  );

  return renderPayPage({
    locale: LOCALE,
    path: lpaPath(lpa),
    route: AMOUNT_ROUTE,
    meta: { title: meta.title, description: meta.description },
    assets,
    main,
  });
}

// The calculator's row labels, in the order src/lean/client/in-hand.ts fills them.
export const IN_HAND_ROWS = [
  "In hand a month",
  "Old regime, a month",
  "In hand a year",
  "Income tax a year",
  "Your EPF a year",
  "Gross salary",
] as const;

export async function renderInHandHub(assets: LeanAssets): Promise<string> {
  const frame = await toolFrame(LOCALE, "inHand");
  const app = freeToolJsonLd(
    {
      name: `In hand salary calculator by ${BRAND.name}`,
      path: IN_HAND_HUB_PATH,
      description: IN_HUB_META.description,
    },
    appUrl(),
    LOCALE,
  );
  const r = IN_RULES;
  const assumptions = [
    `Basic pay is ${r.basicShare * 100}% of CTC. The labour codes in force since 21 November 2025 count at least half of pay as wages for EPF.`,
    `EPF is 12% of basic from you and 12% from your employer, counted up to the ${rupees(r.pfWageCeiling)} monthly wage ceiling (raised from ${rupees(15_000)} on 17 September 2026), or on your full basic if you pick that. The employer's share is inside the CTC.`,
    `Professional tax is a state tax of at most ${rupees(r.professionalTax)} a year. Some states charge less or none: set yours in the calculator.`,
    `New regime (the default): ${rupees(r.newRegime.standardDeduction)} standard deduction, slabs from nil up to ${rupees(4 * LAKH)} to 30% above ${rupees(24 * LAKH)}, a rebate that cancels all tax up to ${rupees(r.newRegime.rebateLimit)} of taxable income with marginal relief just above, and 4% cess.`,
    `Old regime: ${rupees(r.oldRegime.standardDeduction)} standard deduction, professional tax and your EPF (up to ${rupees(r.oldRegime.savingsMax)} under section 123) deducted, slabs from nil up to ${rupees(2.5 * LAKH)} to 30% above ${rupees(10 * LAKH)}, a rebate up to ${rupees(r.oldRegime.rebateMax)} up to ${rupees(r.oldRegime.rebateLimit)}, and 4% cess. No HRA or other savings.`,
    `No gratuity, bonus or insurance inside the CTC, and no other income. Up to a CTC of ${rupees(50 * LAKH)}, where a surcharge never applies.`,
  ];
  const faq = [
    {
      question: "What is in hand salary?",
      answer:
        "The money paid into your bank account each month: your CTC less the employer's EPF, your own EPF, professional tax and income tax (TDS).",
    },
    {
      question: "How much salary is tax free in FY 2026-27?",
      answer: `Under the new regime, up to ${rupees(r.newRegime.rebateLimit + r.newRegime.standardDeduction)} of salary a year after the employer's EPF: ${rupees(r.newRegime.rebateLimit)} of taxable income covered by the rebate plus the ${rupees(r.newRegime.standardDeduction)} standard deduction.`,
    },
    {
      question: "Which tax regime should I pick?",
      answer: `The new regime is the default and leaves more in hand unless you claim large deductions such as HRA or a home loan. ${OLD_NOTE}`,
    },
  ];

  const main = () => (
    <Fragment>
      <header class="h">
        <ToolBack back={frame.back} />
        <p>{W.hubEyebrow}</p>
        <h1>{W.hubTitle}</h1>
        <p class="l">{W.hubLead}</p>
        <ToolArt art={frame.art} />
      </header>
      <div class="w">
        <div class="k">
          <div>
            <form
              class="z"
              data-l={IN_HAND_ROWS.join("|")}
              data-e={W.empty}
              data-x={`Enter a CTC up to ${rupees(50 * LAKH)} and professional tax up to ${rupees(r.professionalTax)}.`}
              data-n="New regime unless marked old. The old regime claims only your EPF."
            >
              <div class="g3">
                <label>
                  {W.ctcLabel}
                  <input name="a" placeholder="12,00,000" />
                </label>
                <label>
                  {W.pfLabel}
                  <select name="p">
                    <option value="ceiling" selected>
                      {W.ceiling}
                    </option>
                    <option value="basic">{W.fullBasic}</option>
                  </select>
                </label>
                <label>
                  {W.ptLabel}
                  <input name="t" value={String(r.professionalTax)} />
                </label>
              </div>
              <section aria-live="polite">
                <h2>{W.result}</h2>
                <output>
                  <p class="e">{W.empty}</p>
                </output>
              </section>
            </form>
          </div>
        </div>
        <hr />
        <section class="f g1 gw">
          <h2>{W.table}</h2>
          <p>{IN_BASIS}</p>
          <table>
            <tr>
              <th>{W.ctc}</th>
              <th>{W.newRegime}</th>
              <th>{W.oldRegime}</th>
              <th>{W.basicCol}</th>
            </tr>
            {IN_LPAS.map((lpa) => {
              const pay = inHand(lpa * LAKH);
              return (
                <tr>
                  <td>
                    <a href={lpaSlug(lpa)}>{lpaName(lpa)}</a>
                  </td>
                  <td>{rupees(pay.month)}</td>
                  <td>{rupees(pay.oldMonth)}</td>
                  <td>{rupees(inHand(lpa * LAKH, { pf: "basic" }).month)}</td>
                </tr>
              );
            })}
          </table>
        </section>
        <hr />
        <Steps title={W.how} items={assumptions} plain />
        <hr />
        <Questions title={W.questions} items={faq} />
        <hr />
        <Sources />
        <hr />
      </div>
    </Fragment>
  );

  return renderPayPage({
    locale: LOCALE,
    path: IN_HAND_HUB_PATH,
    route: AMOUNT_ROUTE,
    meta: IN_HUB_META,
    assets,
    scripts: [assets.scripts.inHand],
    jsonLd: [app],
    main,
    after: <MoreTools frame={frame} />,
  });
}
