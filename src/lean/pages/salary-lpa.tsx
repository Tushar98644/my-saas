/** @jsxImportSource @/lean */
import { BRAND } from "@/config/brand";
import {
  checkedOn,
  IN_CHECKED,
  IN_COMMON,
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
  inHandRows,
  LAKH,
  lpaSlug,
  nearbyLpas,
  parseCtc,
  rupees,
} from "@/features/salaries/lib/in-tax";
import { fmt } from "@/i18n/fmt";
import { loadMessages } from "@/i18n/messages";
import { appUrl } from "@/lib/env";
import { freeToolJsonLd } from "@/lib/seo/json-ld";
import type { LeanAssets } from "../assets";
import {
  AMOUNT_ROUTE,
  AnswerPanel,
  Beside,
  Calculator,
  each,
  LinkLine,
  LinkList,
  Note,
  Pairs,
  renderPayPage,
  Section,
  SourceList,
  Split,
  Steps,
  Table,
  WideTable,
} from "./salary-parts";

const CHECKED = fmt(W.checked, { ...IN_HAND_VALUES, checked: checkedOn(IN_CHECKED) });

const Sources = () => (
  <Section title={W.sources}>
    <SourceList sources={IN_SOURCES} />
  </Section>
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
  const parts = { year, tax, employeePf, employerPf, professionalTax };
  const partOf = (key: string) => Object.keys(parts).indexOf(key) + 1 || undefined;
  const { before, tax: due, noTax, newWins, oldWins, fullPf } = w.faq;

  return renderPayPage({
    locale: "en",
    path: lpaPath(lpa),
    route: AMOUNT_ROUTE,
    meta: { title: meta.title, description: meta.description },
    assets,
    tool: "inHand",
    parent: [IN_HAND_HUB_PATH, W.hub.h1],
    title: fmt(w.h1, values),
    lead: meta.answer,
    updated: CHECKED,
    questions: {
      title: W.questions,
      items: [before, tax === 0 ? noTax : due, gap >= 0 ? newWins : oldWins, fullPf],
      values,
    },
    main: () => [
      <div class="hv">
        <AnswerPanel title={w.breakdown}>
          <p class="bg">
            {amounts.month} <small>{w.rows.month}</small>
          </p>
          <Split parts={Object.values(parts).map((size) => ({ size }))} />
          <Pairs rows={keys.map((key) => [fmt(labels[key], values), amounts[key], partOf(key)])} />
        </AnswerPanel>
        <div class="pz">
          <Section title={w.regimes}>
            <Table
              head={[name, w.rows.month]}
              rows={[
                [w.regimesHead[1], amounts.month],
                [w.regimesHead[2], amounts.oldMonth],
              ]}
              bars={{ column: 1, sizes: [month, pay.oldMonth] }}
            />
            <Table
              head={w.regimesHead.map((cell) => fmt(cell, values))}
              rows={w.regimesRows.map((row) => row.map((cell) => fmt(cell, values)))}
            />
            <Note>{W.oldNote}</Note>
            <Note>{fmt(w.fullPf, values)}</Note>
            <LinkLine link={[IN_HAND_HUB_PATH, w.ownCtc]} />
          </Section>
          <Section title={w.nearby}>
            <LinkList
              grid
              links={nearbyLpas(lpa).map((other) => [
                lpaSlug(other),
                fmt(w.h1, { name: lpaName(other) }),
              ])}
            />
            <LinkLine link={[IN_HAND_HUB_PATH, w.all]} />
          </Section>
        </div>
      </div>,
      <Beside>
        <Steps title={W.how} items={w.steps} values={values} />
        <Sources />
      </Beside>,
    ],
  });
}

const EXAMPLE = "12,00,000";

export async function renderInHandHub(assets: LeanAssets): Promise<string> {
  const t = await loadMessages("en", "salaryCalculator");
  const w = W.hub;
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

  const example = inHandRows(inHand(parseCtc(EXAMPLE) ?? LAKH));
  const rows = Object.entries(w.rows).map(([key, label]) => ({ key, label, value: example[key] }));

  return renderPayPage({
    locale: "en",
    path: IN_HAND_HUB_PATH,
    route: AMOUNT_ROUTE,
    meta: IN_HUB_META,
    assets,
    scripts: [assets.scripts.inHand],
    jsonLd: [freeToolJsonLd(app, appUrl(), "en")],
    tool: "inHand",
    title: w.h1,
    lead: w.lead,
    updated: CHECKED,
    questions: { title: W.questions, items: w.faq, values },
    main: () => [
      <Calculator
        id="ih"
        says={{ e: w.empty, i: w.tooHigh, n: w.note }}
        tool={t.tool}
        currency="INR"
        title={IN_COMMON.form}
        fields={[
          { name: "a", label: w.ctc, placeholder: EXAMPLE, hint: w.ctcHint },
          {
            name: "p",
            label: w.pf,
            type: "select",
            value: "ceiling",
            options: [
              ["ceiling", fmt(w.pfCeiling, values)],
              ["basic", w.pfBasic],
            ],
          },
          { name: "t", label: w.pt, type: "int", max: 2500, value: String(professionalTax) },
        ]}
        answer={{
          title: rows[0]!.label,
          example: t.tool.example,
          main: rows[0]!,
          rows: rows.slice(1),
          parts: ["year", "tax", "employeePf"],
          note: w.note,
        }}
      />,
      <WideTable
        title={w.table}
        intro={values.basis}
        head={w.tableHead}
        bars={{ column: 1, sizes: IN_LPAS.map((lpa) => inHand(lpa * LAKH).month) }}
        rows={IN_LPAS.map((lpa) => {
          const pay = inHand(lpa * LAKH);
          const full = inHand(lpa * LAKH, { pf: "basic" });
          return [
            <a href={lpaSlug(lpa)}>{lpaName(lpa).replace(" ", "\u00a0")}</a>,
            ...[pay.month, pay.oldMonth, full.month].map(rupees),
          ];
        })}
      />,
      <Beside>
        <Steps title={W.how} items={w.assumptions} values={values} plain />
        <Sources />
      </Beside>,
    ],
  });
}
