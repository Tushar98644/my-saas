/** @jsxImportSource @/lean */
// India's in-hand salary pages as plain HTML, in English only: one per CTC (/salary-to-hourly-calculator/
// 12-lpa-in-hand-salary) and the hub with its calculator (/salary-to-hourly-calculator/in-hand-salary-calculator),
// written to public/_l/p/en/salary by src/lean/build.ts beside the pay amount pages. The sums and their
// sources are src/features/salaries/lib/in-tax.ts; the words and addresses src/features/salaries/lib/in-copy.ts.
import { toolFrame } from "@/components/site/tool-frame";
import { BRAND } from "@/config/brand";
import {
  checkedOn,
  IN_CHECKED,
  IN_HAND_HUB_PATH,
  IN_HAND_VALUES,
  IN_HAND_WORDS as W,
  IN_HUB_META,
  IN_SOURCES,
  lpaMeta,
  lpaName,
  lpaPath,
} from "@/features/salaries/lib/in-copy";
import {
  IN_LPAS,
  IN_RULES,
  inHand,
  LAKH,
  lpaSlug,
  nearbyLpas,
  rupees,
} from "@/features/salaries/lib/in-tax";
import { fmt } from "@/i18n/fmt";
import { appUrl } from "@/lib/env";
import { freeToolJsonLd } from "@/lib/seo/json-ld";
import type { LeanAssets } from "../assets";
import { Fragment } from "../jsx-runtime";
import { MoreTools, ToolArt, ToolBack } from "../tool-parts";
import {
  AMOUNT_ROUTE,
  Card,
  each,
  LinkLine,
  LinkList,
  Pairs,
  PayHead,
  Questions,
  renderPayPage,
  Result,
  Ruled,
  SourceList,
  Steps,
  Table,
  WideTable,
} from "./salary-parts";

const Sources = () => (
  <section class="f n">
    <h2>{W.sources}</h2>
    <SourceList sources={IN_SOURCES} />
    <p>{fmt(W.checked, { ...IN_HAND_VALUES, checked: checkedOn(IN_CHECKED) })}</p>
  </section>
);

export function renderLpaPage(lpa: number, assets: LeanAssets): Promise<string> {
  const w = W.page;
  const name = lpaName(lpa);
  const { pay, ...meta } = lpaMeta(lpa);
  const full = inHand(lpa * LAKH, { pf: "basic" });
  const { taxable, slabTax, rebate, cess, tax } = pay.newRegime;
  const gap = pay.month - pay.oldMonth;
  const { ctc, basic, employerPf, gross, employeePf, professionalTax, year, month } = pay;
  const amounts = each(rupees, {
    ...{ ctc, basic, employerPf, gross, employeePf, professionalTax, year, month },
    ...{ taxable, slabTax, rebate, cess, tax },
    standard: IN_RULES.newRegime.standardDeduction,
    ctcMonth: ctc / 12,
    basicMonth: basic / 12,
    pfMonth: employeePf / 12,
    taxMonth: tax / 12,
    oldTaxable: pay.oldRegime.taxable,
    oldTax: pay.oldRegime.tax,
    oldMonth: pay.oldMonth,
    gap: Math.abs(gap),
    fullMonth: full.month,
    fullPfMonth: full.employeePf / 12,
  });
  const values = { ...IN_HAND_VALUES, ...amounts, name };
  const relief = rebate > 0 && taxable > IN_RULES.newRegime.rebateLimit;
  const labels = { ...w.rows, ...(relief ? { rebate: w.relief } : {}) };
  const keys = Object.keys(w.rows) as (keyof typeof w.rows)[];
  const { before, tax: due, noTax, newWins, oldWins, fullPf } = w.faq;

  return renderPayPage({
    locale: "en",
    path: lpaPath(lpa),
    route: AMOUNT_ROUTE,
    meta: { title: meta.title, description: meta.description },
    assets,
    main: () => (
      <Fragment>
        <PayHead
          eyebrow={w.eyebrow}
          title={fmt(w.h1, values)}
          lead={meta.answer}
          basis={fmt(w.fullPf, values)}
        />
        <div class="w">
          <Ruled
            parts={[
              <section class="f g1">
                <div>
                  <h2>{w.breakdown}</h2>
                  <Pairs rows={keys.map((key) => [fmt(labels[key], values), amounts[key]])} />
                </div>
                <div>
                  <h2>{w.regimes}</h2>
                  <Table
                    head={w.regimesHead.map((cell) => fmt(cell, values))}
                    rows={w.regimesRows.map((row) => row.map((cell) => fmt(cell, values)))}
                  />
                  <p>{W.oldNote}</p>
                </div>
              </section>,
              <Steps title={W.how} items={w.steps} values={values}>
                <LinkLine link={[IN_HAND_HUB_PATH, w.ownCtc]} />
              </Steps>,
              <Questions
                title={W.questions}
                items={[before, tax === 0 ? noTax : due, gap >= 0 ? newWins : oldWins, fullPf]}
                values={values}
              />,
              <section class="f n">
                <h2>{w.nearby}</h2>
                <LinkList
                  links={nearbyLpas(lpa).map((other) => [
                    lpaSlug(other),
                    fmt(w.h1, { name: lpaName(other) }),
                  ])}
                />
                <LinkLine link={[IN_HAND_HUB_PATH, w.all]} />
              </section>,
              <Sources />,
            ]}
          />
        </div>
      </Fragment>
    ),
  });
}

export async function renderInHandHub(assets: LeanAssets): Promise<string> {
  const w = W.hub;
  const frame = await toolFrame("en", "inHand");
  const { newRegime, oldRegime, professionalTax } = IN_RULES;
  const values = {
    ...IN_HAND_VALUES,
    ...each(rupees, {
      freeSalary: newRegime.rebateLimit + newRegime.standardDeduction,
      oldStandard: oldRegime.standardDeduction,
      savingsMax: oldRegime.savingsMax,
      oldRebateMax: oldRegime.rebateMax,
      oldRebateLimit: oldRegime.rebateLimit,
    }),
  };
  const app = {
    name: `${w.h1} by ${BRAND.name}`,
    path: IN_HAND_HUB_PATH,
    description: IN_HUB_META.description,
  };

  return renderPayPage({
    locale: "en",
    path: IN_HAND_HUB_PATH,
    route: AMOUNT_ROUTE,
    meta: IN_HUB_META,
    assets,
    scripts: [assets.scripts.inHand],
    jsonLd: [freeToolJsonLd(app, appUrl(), "en")],
    main: () => (
      <Fragment>
        <header class="h">
          <ToolBack back={frame.back} />
          <p>{w.eyebrow}</p>
          <h1>{w.h1}</h1>
          <p class="l">{fmt(w.lead, values)}</p>
          <ToolArt art={frame.art} />
        </header>
        <div class="w">
          <Ruled
            parts={[
              <Card>
                <form
                  class="z"
                  data-l={w.rows}
                  data-e={w.empty}
                  data-x={fmt(w.tooHigh, values)}
                  data-n={w.note}
                >
                  <div class="g3">
                    <label>
                      {w.ctc}
                      <input name="a" placeholder="12,00,000" />
                    </label>
                    <label>
                      {w.pf}
                      <select name="p">
                        <option value="ceiling" selected>
                          {fmt(w.pfCeiling, values)}
                        </option>
                        <option value="basic">{w.pfBasic}</option>
                      </select>
                    </label>
                    <label>
                      {w.pt}
                      <input name="t" value={String(professionalTax)} />
                    </label>
                  </div>
                  <Result title={w.result}>
                    <p class="e">{w.empty}</p>
                  </Result>
                </form>
              </Card>,
              <WideTable
                title={w.table}
                intro={values.basis}
                head={w.tableHead}
                rows={IN_LPAS.map((lpa) => {
                  const pay = inHand(lpa * LAKH);
                  const full = inHand(lpa * LAKH, { pf: "basic" });
                  return [
                    <a href={lpaSlug(lpa)}>{lpaName(lpa)}</a>,
                    ...[pay.month, pay.oldMonth, full.month].map(rupees),
                  ];
                })}
                bare
              />,
              <Steps title={W.how} items={w.assumptions} values={values} plain />,
              <Questions title={W.questions} items={w.faq} values={values} />,
              <Sources />,
            ]}
          />
        </div>
      </Fragment>
    ),
    after: <MoreTools frame={frame} />,
  });
}
