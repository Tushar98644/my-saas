/** @jsxImportSource @/lean */
// Parts of the English (US) salary amount pages: take-home pay after federal tax (src/features/salaries/lib/us-tax.ts), and the
// links to the page asked the other way round, the neighbours and the common round amounts.
import { fmt } from "@/i18n/fmt";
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
import { Fragment } from "../jsx-runtime";

const usd = (value: number) => money(value, "en", false);

const states = `${NO_WAGE_TAX_STATES.slice(0, -1).join(", ")} and ${NO_WAGE_TAX_STATES.at(-1)}`;

export const US_TAX_WORDS = {
  title: "Take-home pay after federal tax",
  intro: `An estimate for a single filer with the ${usd(US_STANDARD_DEDUCTION)} standard deduction in tax year ${US_TAX_YEAR}. It takes off federal income tax, Social Security and Medicare. State and local tax are not taken off.`,
  states: `States with no tax on wages: ${states}.`,
  gross: "Pay before tax",
  incomeTax: "Federal income tax",
  socialSecurity: "Social Security (6.2%)",
  socialSecurityCapped: `Social Security (6.2% of the first ${usd(SOCIAL_SECURITY.wageBase)})`,
  medicare: "Medicare (1.45%)",
  medicareExtra: `Medicare (1.45%, and 0.9% over ${usd(MEDICARE.extraOver)})`,
  year: "Take-home a year",
  month: "Take-home a month",
  biweek: "Take-home every two weeks",
  // Added to the "before or after tax" answer.
  faq: "For a single filer in {year}, federal tax leaves about {net} a year, or {month} a month, before state tax.",
  otherWay: "The other way round:",
  common: "Common amounts",
} as const;

export function UsTakeHome({ gross }: { gross: number }) {
  const pay = usTakeHome(gross);
  const words = US_TAX_WORDS;
  const rows: [string, number][] = [
    [words.gross, pay.gross],
    [words.incomeTax, pay.incomeTax],
    [
      gross > SOCIAL_SECURITY.wageBase ? words.socialSecurityCapped : words.socialSecurity,
      pay.socialSecurity,
    ],
    [gross > MEDICARE.extraOver ? words.medicareExtra : words.medicare, pay.medicare],
    [words.year, pay.takeHome],
    [words.month, pay.month],
    [words.biweek, pay.biweek],
  ];
  return (
    <Fragment>
      <hr />
      <section class="f g1">
        <div>
          <h2>{words.title}</h2>
          <p>{words.intro}</p>
          <p>{words.states}</p>
        </div>
        <div>
          <dl class="pl">
            {rows.map(([label, value]) => (
              <Fragment>
                <dt>{label}</dt>
                <dd>{usd(value)}</dd>
              </Fragment>
            ))}
          </dl>
        </div>
      </section>
    </Fragment>
  );
}

// The FAQ's tax answer with the page's own take-home after it.
export function usTaxAnswer(answer: string, gross: number): string {
  const pay = usTakeHome(gross);
  const more = fmt(US_TAX_WORDS.faq, {
    year: String(US_TAX_YEAR),
    net: usd(pay.takeHome),
    month: usd(pay.month),
  });
  return `${answer} ${more}`;
}

// The page asked the other way round, five neighbours either side, and the common round amounts.
export function UsLinks({ item, amount }: { item: PayAmount; amount: AmountWords }) {
  const near = nearbyAmounts(item, 5, "en");
  const common = commonAmounts(item, near);
  const other = otherWayAmount(item);
  const list = (items: PayAmount[]) => (
    <ul>
      {items.map((each) => (
        <li>
          <a href={each.slug}>{amountLabel(amount, each, "en")}</a>
        </li>
      ))}
    </ul>
  );
  return (
    <Fragment>
      {other ? (
        <p>
          {US_TAX_WORDS.otherWay}{" "}
          <a href={other.slug}>{amountMeta(amount, other, "en").question}</a>
        </p>
      ) : null}
      {list(near)}
      {common.length ? (
        <Fragment>
          <h3>{US_TAX_WORDS.common}</h3>
          {list(common)}
        </Fragment>
      ) : null}
    </Fragment>
  );
}
