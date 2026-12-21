/** @jsxImportSource @/lean */
// Parts of the English (US) salary amount pages: take-home pay after federal tax (src/features/salaries/lib/us-tax.ts), and the
// links to the page asked the other way round, the neighbours and the common round amounts.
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
import { LinkList, Pairs } from "./salary-parts";

const usd = (value: number) => money(value, "en", false);

const RULES = {
  year: String(US_TAX_YEAR),
  deduction: usd(US_STANDARD_DEDUCTION),
  states: `${NO_WAGE_TAX_STATES.slice(0, -1).join(", ")} and ${NO_WAGE_TAX_STATES.at(-1)}`,
  wageBase: usd(SOCIAL_SECURITY.wageBase),
  extraOver: usd(MEDICARE.extraOver),
};

export function UsTakeHome({ gross }: { gross: number }) {
  const pay = usTakeHome(gross);
  const capped = gross > SOCIAL_SECURITY.wageBase;
  const extra = gross > MEDICARE.extraOver;
  const rows: [string, number][] = [
    [W.gross, pay.gross],
    [W.incomeTax, pay.incomeTax],
    [capped ? W.socialSecurityCapped : W.socialSecurity, pay.socialSecurity],
    [extra ? W.medicareExtra : W.medicare, pay.medicare],
    [W.takeHome, pay.takeHome],
    [W.month, pay.month],
    [W.biweek, pay.biweek],
  ];
  return (
    <Fragment>
      <hr />
      <section class="f g1">
        <div>
          <h2>{W.title}</h2>
          <p>{fmt(W.intro, RULES)}</p>
          <p>{fmt(W.states, RULES)}</p>
        </div>
        <div>
          <Pairs rows={rows.map(([label, value]) => [fmt(label, RULES), usd(value)])} />
        </div>
      </section>
    </Fragment>
  );
}

// The FAQ's tax answer with the page's own take-home after it.
export function usTaxAnswer(answer: string, gross: number): string {
  const { takeHome, month } = usTakeHome(gross);
  return `${answer} ${fmt(W.faq, { ...RULES, net: usd(takeHome), month: usd(month) })}`;
}

// The page asked the other way round, five neighbours either side, and the common round amounts.
export function UsLinks({ item, amount }: { item: PayAmount; amount: AmountWords }) {
  const near = nearbyAmounts(item, 5, "en");
  const common = commonAmounts(item, near);
  const other = otherWayAmount(item);
  const list = (items: PayAmount[]) => (
    <LinkList links={items.map((each) => [each.slug, amountLabel(amount, each, "en")])} />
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
