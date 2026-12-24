/** @jsxImportSource @/lean */
import W from "@/data/salaries/us-tax.json";
import {
  amountLabel,
  amountMeta,
  money,
  type AmountWords,
} from "@/features/salaries/lib/amount-copy";
import {
  commonAmounts,
  nearbyAmounts,
  otherWayAmount,
  type PayAmount,
} from "@/features/salaries/lib/amounts";
import {
  MEDICARE,
  NO_WAGE_TAX_STATES,
  SOCIAL_SECURITY,
  US_STANDARD_DEDUCTION,
  US_TAX_YEAR,
  usTakeHome,
} from "@/features/salaries/lib/us-tax";
import { fmt } from "@/i18n/fmt";
import { Fragment } from "../jsx-runtime";
import { LinkList, Note, Pairs, Section, Split, type Pair } from "./salary-parts";
import { PaySourceLine } from "./salary-source";

const usd = (value: number) => money(value, "en", false);

const RULES = {
  year: String(US_TAX_YEAR),
  deduction: usd(US_STANDARD_DEDUCTION),
  states: `${NO_WAGE_TAX_STATES.slice(0, -1).join(", ")} and ${NO_WAGE_TAX_STATES.at(-1)}`,
  wageBase: usd(SOCIAL_SECURITY.wageBase),
  extraOver: usd(MEDICARE.extraOver),
};

export function UsTakeHome({ item, gross }: { item: PayAmount; gross: number }) {
  const pay = usTakeHome(gross);
  const capped = gross > SOCIAL_SECURITY.wageBase;
  const extra = gross > MEDICARE.extraOver;
  const rows: [label: string, amount: number, part?: number][] = [
    [W.gross, pay.gross],
    [W.incomeTax, pay.incomeTax, 2],
    [capped ? W.socialSecurityCapped : W.socialSecurity, pay.socialSecurity, 3],
    [extra ? W.medicareExtra : W.medicare, pay.medicare, 4],
    [W.takeHome, pay.takeHome, 1],
    [W.month, pay.month],
    [W.biweek, pay.biweek],
  ];
  const parts = [pay.takeHome, pay.incomeTax, pay.socialSecurity, pay.medicare];
  return (
    <Section title={W.title}>
      <Split parts={parts.map((size) => ({ size }))} />
      <Pairs
        rows={rows.map(([label, value, part]): Pair => [fmt(label, RULES), usd(value), part])}
      />
      <Note>{fmt(W.intro, RULES)}</Note>
      <Note>{fmt(W.states, RULES)}</Note>
      <PaySourceLine locale="en" item={item} />
    </Section>
  );
}

export function usTaxAnswer(answer: string, gross: number): string {
  const { takeHome, month } = usTakeHome(gross);
  return `${answer} ${fmt(W.faq, { ...RULES, net: usd(takeHome), month: usd(month) })}`;
}

export function UsLinks({ item, amount }: { item: PayAmount; amount: AmountWords }) {
  const near = nearbyAmounts(item, 5, "en");
  const common = commonAmounts(item, near);
  const other = otherWayAmount(item);
  const list = (items: PayAmount[]) => (
    <LinkList grid links={items.map((each) => [each.slug, amountLabel(amount, each, "en")])} />
  );
  return (
    <Fragment>
      {other ? (
        <p>
          {W.otherWay} <a href={other.slug}>{amountMeta(amount, other, "en").question}</a>
        </p>
      ) : null}
      {list(near)}
      {common.length ? (
        <Fragment>
          <h3>{W.common}</h3>
          {list(common)}
        </Fragment>
      ) : null}
    </Fragment>
  );
}
