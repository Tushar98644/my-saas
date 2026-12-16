/** @jsxImportSource @/lean */
// India's gratuity, salary hike and leave encashment calculators as plain HTML, in English only
// (/salary-to-hourly-calculator/gratuity-calculator, -/salary-hike-calculator, -/leave-encashment-calculator), written
// to public/_l/p/en/salary by src/lean/in-hand-build.ts beside the in-hand salary pages. The page prints its example
// with the same code the browser runs (src/lib/pay/in-labour.ts inLabourResult, src/lean/client/in-labour.ts).
import { pageMetadata } from "@/components/site/page-metadata";
import { ROUTES } from "@/components/site/routes";
import { BRAND } from "@/config/brand";
import { loadMessages } from "@/i18n/messages";
import { appUrl } from "@/lib/env";
import {
  IN_HAND_HUB_PATH,
  IN_HAND_LINK,
  IN_LABOUR_CHECKED,
  IN_LABOUR_META,
  IN_LABOUR_SLUG,
  IN_SOURCES,
  inLabourPath,
  lpaPath,
} from "@/lib/pay/in-copy";
import {
  GRATUITY_RULES,
  IN_LABOUR_FORM_ID,
  IN_LABOUR_KINDS,
  IN_LABOUR_ROWS,
  inLabourResult,
  LEAVE_RULES,
  salaryHike,
  type InLabourKind,
} from "@/lib/pay/in-labour";
import { inHand, LAKH, rupees } from "@/lib/pay/in-tax";
import { SEO_PATHS } from "@/lib/seo-pages/paths";
import { freeToolJsonLd } from "@/lib/seo/json-ld";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment, type Html } from "../jsx-runtime";
import { Document, shellWords } from "../shell";

const LOCALE = "en" as const;
const CHECKED = new Date(`${IN_LABOUR_CHECKED}T00:00:00Z`).toLocaleDateString("en-IN", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

// The words every calculator page shares (English only).
const C = {
  updated: `Rules for 2026, checked ${CHECKED}.`,
  empty: "Enter the amounts to see the result.",
  result: "Result",
  questions: "Questions",
  more: "More India calculators",
  lpa: "12 LPA in hand salary",
  hub: "Salary to hourly calculator",
  sources: "Sources",
};

type Field = {
  name: string;
  label: string;
  type: "money" | "int" | "select";
  value: string;
  options?: readonly (readonly [string, string])[];
  max?: number;
};
type Source = { readonly text: string; readonly href: string };

type Words = {
  eyebrow: string;
  h1: string;
  lead: string;
  fields: Field[];
  rows: Record<string, string>;
  exampleTitle: string;
  example: string[];
  rulesTitle: string;
  rulesHead: string[];
  rules: string[][];
  faq: { question: string; answer: string }[];
  sources: readonly Source[];
};

const ITA_2025 = {
  text: "Income-tax Act, 2025: section 19 (gratuity and leave encashment) and section 536, Gazette of India",
  href: "https://egazette.gov.in/WriteReadData/2025/265620.pdf",
};

// The worked examples, the same numbers the forms open with.
const G = { wage: 60_000, years: 20, months: 7 };
const L = { wage: 30_000, days: 320, years: 20 };
const H = { from: 12 * LAKH, percent: 10, to: 15 * LAKH };

function words(kind: InLabourKind): Words {
  if (kind === "gratuity") {
    const g = GRATUITY_RULES;
    const counted = G.years + 1;
    const covered = inLabourResult("gratuity", {
      w: String(G.wage),
      y: String(G.years),
      m: String(G.months),
      c: "covered",
    });
    const other = inLabourResult("gratuity", {
      w: String(G.wage),
      y: String(G.years),
      m: String(G.months),
      c: "other",
    });
    return {
      eyebrow: "Free tool, India",
      h1: "Gratuity calculator",
      lead: `Gratuity is 15 days' wages for every year of service: last basic pay + DA ÷ 26 × 15 × years, a part year over six months counted as a full year. It is due after five years of continuous service (one year on a fixed-term contract), up to ${rupees(g.cap)}, and that much is tax free.`,
      fields: [
        { name: "w", label: "Last basic + DA a month (₹)", type: "money", value: "60,000" },
        { name: "y", label: "Years of service", type: "int", value: String(G.years), max: 60 },
        { name: "m", label: "And months", type: "int", value: String(G.months), max: 11 },
        {
          name: "c",
          label: "Your job",
          type: "select",
          value: "covered",
          options: [
            ["covered", "Employer with 10+ staff"],
            ["fixed", "Fixed-term contract"],
            ["other", "Employer not covered"],
          ],
        },
        { name: "r", label: "Gratuity paid, if known (₹)", type: "money", value: "" },
      ],
      rows: {
        years: "Years counted",
        gratuity: "Gratuity",
        taxFree: "Tax free",
        taxable: "Taxable",
      },
      exampleTitle: `Example: ${rupees(G.wage)} a month for ${G.years} years and ${G.months} months`,
      example: [
        `Years counted: ${G.years} years and ${G.months} months is ${counted} years, because the last ${G.months} months are more than six.`,
        `One year's gratuity: ${rupees(G.wage)} ÷ 26 × 15 = ${rupees((G.wage / g.monthDays) * g.days)}.`,
        `Gratuity: ${rupees((G.wage / g.monthDays) * g.days)} × ${counted} = ${covered?.rows.gratuity}, below the ${rupees(g.cap)} cap, so all of it is tax free.`,
        `Employer not covered by the law: the tax-free part is half a month's average pay for each completed year, ${rupees(G.wage)} ÷ 2 × ${G.years} = ${other?.rows.taxFree}.`,
      ],
      rulesTitle: "Gratuity rules in 2026",
      rulesHead: ["Your job", "Due after", "Gratuity", "Tax free"],
      rules: [
        [
          "Employer with 10 or more employees (Code on Social Security)",
          "5 years of continuous service",
          "Last basic + DA ÷ 26 × 15 × years, a part year over 6 months counted",
          `The amount the law gives, up to ${rupees(g.cap)}`,
        ],
        ["Fixed-term contract there", "1 year", "The same, pro rata", "The same"],
        ["Death or disablement", "Any length of service", "The same", "The same"],
        [
          "Employer not covered",
          "The employer's own policy",
          "The employer's own policy",
          `The least of: gratuity paid, ${rupees(g.taxCap)}, and half a month's average basic + DA of the last 10 months × completed years`,
        ],
        ["Central or State Government", "Service rules", "Service rules", "All of it"],
      ],
      faq: [
        {
          question: "Can I get gratuity after 4 years and 7 months?",
          answer:
            "Not by right. Section 53 of the Code on Social Security asks for five years of continuous service; rounding a part year over six months up only counts once you qualify. Section 54 counts a year in which you actually worked 240 days, and whether that tops up a fifth year is disputed, so ask your employer. The five years are not needed when the job ends by death or disablement, and a fixed-term contract needs one year.",
        },
        {
          question: "What is the maximum gratuity?",
          answer: `${rupees(g.cap)}, the ceiling notified in March 2018 under the Payment of Gratuity Act and kept by the Code on Social Security (section 164). An employer may pay more by agreement (section 53(5)); anything above the amount the law gives is taxed as salary.`,
        },
        {
          question: "Is gratuity taxable?",
          answer: `Under the law's formula, no: the Income-tax Act, 2025 deducts it from salary up to the formula amount and ${rupees(g.cap)} (section 19, the old section 10(10)). If your employer is not covered, the tax-free part is the least of the gratuity, ${rupees(g.taxCap)} for your whole working life, and half a month's average pay for each completed year. A government employee's gratuity is tax free in full.`,
        },
        {
          question: "What counts as wages for gratuity?",
          answer:
            "Basic pay, dearness allowance and retaining allowance. Under the Code on Social Security, if the allowances left out (HRA, conveyance, overtime, commission and the like) are more than half of your pay, the part above half is added back to wages (section 2(88)), so a low basic no longer shrinks your gratuity.",
        },
        {
          question: "Is gratuity part of my CTC?",
          answer: `Many employers put it in the CTC at about 4.81% of basic pay a year (15 ÷ 26 ÷ 12), and pay it only when you leave after qualifying. The in hand salary pages leave it out of the CTC.`,
        },
      ],
      sources: [
        {
          text: "Code on Social Security, 2020: sections 2(88), 53, 54 and 164, India Code",
          href: "https://www.indiacode.nic.in/handle/123456789/16823",
        },
        {
          text: "PIB: labour codes in force from 21 November 2025, fixed-term gratuity after one year",
          href: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2192524",
        },
        {
          text: "PRS: Social Security (Central) Rules, 2026 (G.S.R. 344(E), 8 May 2026)",
          href: "https://prsindia.org/billtrack/the-social-security-central-rules-2026",
        },
        ITA_2025,
        {
          text: "Income Tax Department: the ₹20 lakh gratuity limit (S.O. 1420(E) and S.O. 1213(E))",
          href: "https://www.incometaxindia.gov.in/w/what-is-the-effective-date-of-enhancement-of-limit-of-gratuity-from-rs-10-lakh-to-20-lakh-for-purpose-of-tax-exemption-computation-under-section-10-10-ii-",
        },
      ],
    };
  }
  if (kind === "leave") {
    const r = LEAVE_RULES;
    const example = inLabourResult("leave", {
      w: String(L.wage),
      d: String(L.days),
      y: String(L.years),
      v: "30",
    });
    const at26 = inLabourResult("leave", {
      w: String(L.wage),
      d: String(L.days),
      y: String(L.years),
      v: "26",
    });
    return {
      eyebrow: "Free tool, India",
      h1: "Leave encashment calculator",
      lead: `Leave encashment is your basic pay + DA ÷ 30 × the days of earned leave you cash in. When you leave a private job, it is tax free up to the least of the payment, your leave at credit (at most 30 days a year of service), ten months' pay and ${rupees(r.taxCap)}.`,
      fields: [
        { name: "w", label: "Basic + DA a month (₹)", type: "money", value: "30,000" },
        { name: "d", label: "Days of earned leave", type: "int", value: String(L.days), max: 2000 },
        {
          name: "y",
          label: "Completed years of service",
          type: "int",
          value: String(L.years),
          max: 60,
        },
        {
          name: "v",
          label: "A day's pay is a month's",
          type: "select",
          value: "30",
          options: [
            ["30", "÷ 30 (calendar days)"],
            ["26", "÷ 26 (working days)"],
          ],
        },
        {
          name: "e",
          label: "Employer",
          type: "select",
          value: "private",
          options: [
            ["private", "Private or PSU"],
            ["government", "Central or State Government"],
          ],
        },
        {
          name: "t",
          label: "Cashed in",
          type: "select",
          value: "leaving",
          options: [
            ["leaving", "On retirement or leaving"],
            ["service", "While still in the job"],
          ],
        },
      ],
      rows: {
        day: "A day's pay",
        payout: "Leave encashment",
        taxFree: "Tax free",
        taxable: "Taxable",
      },
      exampleTitle: `Example: ${L.days} days on ${rupees(L.wage)} a month, after ${L.years} years`,
      example: [
        `A day's pay: ${rupees(L.wage)} ÷ 30 = ${example?.rows.day}.`,
        `Leave encashment: ${example?.rows.day} × ${L.days} days = ${example?.rows.payout}.`,
        `Tax free on leaving: the least of ${example?.rows.payout} paid, ${example?.rows.payout} for ${L.days} days at credit (below ${r.daysPerYear * L.years}, 30 days × ${L.years} years), ${rupees(L.wage * r.months)} for ten months' pay and ${rupees(r.taxCap)}: ${example?.rows.taxFree}. The other ${example?.rows.taxable} is taxed as salary.`,
        `An employer who divides by 26 pays ${at26?.rows.day} a day, ${at26?.rows.payout} in all; the tax-free part stays ${at26?.rows.taxFree}.`,
      ],
      rulesTitle: "Leave encashment tax rules in 2026",
      rulesHead: ["When and who", "Tax free"],
      rules: [
        [
          "On retirement or leaving, private or PSU employee",
          `The least of: the payment; leave at credit (at most 30 days a year of service) × average basic + DA a day; 10 months' average basic + DA; ${rupees(r.taxCap)} for your whole working life`,
        ],
        ["On retirement, Central or State Government employee", "All of it"],
        ["While still in the job, anyone", "None: taxed as salary"],
        [
          "Left before 1 April 2023",
          `The limit was ${rupees(r.oldTaxCap)} instead of ${rupees(r.taxCap)}`,
        ],
      ],
      faq: [
        {
          question: "Why divide by 30 and not 26?",
          answer:
            "The central government's leave rules (CCS (Leave) Rules, rule 39) pay pay + DA ÷ 30 a day, and many company policies do the same, counting every day of the month. Some employers divide by 26 working days, which pays more a day. Pick what your leave policy says; the tax-free limit here always uses 30.",
        },
        {
          question: "Is leave encashment on resignation tax free?",
          answer: `Yes, within the same limits: the Income-tax Act covers leave cashed in at retirement "whether on superannuation or otherwise", and the Income Tax Department reads that to include resignation. Leave cashed in while you stay in the job is taxed in full.`,
        },
        {
          question: "What is the ₹25 lakh limit?",
          answer: `CBDT Notification 31/2023 raised the tax-free limit for non-government employees from ${rupees(r.oldTaxCap)}, fixed in 2002, to ${rupees(r.taxCap)} from 1 April 2023. It is for your whole working life: tax-free leave encashment from earlier jobs counts against it. The Income-tax Act, 2025 keeps it (sections 19 and 536).`,
        },
        {
          question: "What salary is used for leave encashment?",
          answer:
            "Basic pay and dearness allowance, without HRA or other allowances. For the tax limits the Act uses the average of the last ten months; this calculator takes the pay you enter as that average.",
        },
      ],
      sources: [
        ITA_2025,
        {
          text: "PIB: tax-free leave encashment raised to ₹25 lakh (Notification 31/2023)",
          href: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=1927265",
        },
        {
          text: "DoPT: CCS (Leave) Rules, 1972, rule 39 (pay + DA ÷ 30)",
          href: "https://documents.doptcirculars.nic.in/D2/D02est/updatedccsleaverulesN9ExV.pdf",
        },
      ],
    };
  }
  const up = salaryHike({ from: H.from, percent: H.percent });
  const back = salaryHike({ from: H.from, to: H.to });
  const taxBefore = inHand(up.from).newRegime.tax;
  const taxAfter = inHand(up.to).newRegime.tax;
  return {
    eyebrow: "Free tool, India",
    h1: "Salary hike calculator",
    lead: `Enter your CTC and hike % to see your new CTC and how much more you take home each month, or your old and new CTC to get the hike %. New CTC = CTC × (1 + hike ÷ 100). In hand pay is for FY 2026-27, new tax regime.`,
    fields: [
      { name: "a", label: "Current salary (₹ or lakhs)", type: "money", value: "12,00,000" },
      {
        name: "p",
        label: "Salary is",
        type: "select",
        value: "year",
        options: [
          ["year", "CTC a year"],
          ["month", "A month"],
        ],
      },
      { name: "h", label: "Hike %", type: "money", value: String(H.percent) },
      { name: "n", label: "Or new salary (gives the %)", type: "money", value: "" },
    ],
    rows: {
      to: "New salary",
      percent: "Hike",
      raise: "Raise",
      other: "Raise a month (or a year)",
      handFrom: "In hand a month now",
      handTo: "In hand a month after",
      handRise: "More in hand a month",
    },
    exampleTitle: "Example: a 10% hike on 12 LPA",
    example: [
      `New CTC: ${rupees(H.from)} × 1.10 = ${rupees(up.to)}, a raise of ${rupees(up.raise)} a year, ${rupees(up.other)} a month.`,
      `In hand: ${rupees(up.handFrom ?? 0)} a month now, ${rupees(up.handTo ?? 0)} after, ${rupees((up.handTo ?? 0) - (up.handFrom ?? 0))} more: income tax goes from ${rupees(taxBefore)} to ${rupees(taxAfter)} a year, as taxable income passes the ₹12 lakh rebate limit.`,
      `The other way round: from 12 LPA to 15 LPA is (${rupees(H.to)} − ${rupees(H.from)}) ÷ ${rupees(H.from)} × 100 = ${back.percent}%.`,
    ],
    rulesTitle: "Salary hike formulas",
    rulesHead: ["You know", "Formula", "Example"],
    rules: [
      [
        "CTC and hike %",
        "New CTC = CTC × (1 + hike ÷ 100)",
        `${rupees(H.from)} + 10% = ${rupees(up.to)}`,
      ],
      [
        "Old and new CTC",
        "Hike % = (new − old) ÷ old × 100",
        `12 LPA to 15 LPA = ${back.percent}%`,
      ],
      ["A month's pay", "The same, on the month", `${rupees(50_000)} + 8% = ${rupees(54_000)}`],
      [
        "New in hand pay",
        "New CTC less employer EPF, your EPF, professional tax and income tax",
        `${rupees(up.handTo ?? 0)} a month on ${rupees(up.to)}`,
      ],
    ],
    faq: [
      {
        question: "How do I work out my hike percentage?",
        answer: `Take the new CTC less the old, divide by the old and multiply by 100: from ${rupees(H.from)} to ${rupees(H.to)} is ${rupees(H.to - H.from)} ÷ ${rupees(H.from)} × 100 = ${back.percent}%. Or type both salaries in the calculator.`,
      },
      {
        question: "Why does my in hand pay rise less than my CTC?",
        answer: `Income tax takes a share of every rupee of the raise, at your top slab plus 4% cess, and your EPF and the employer's come out of CTC first if they are on your full basic. A 10% hike on 12 LPA adds ${rupees(up.other)} a month to CTC but ${rupees((up.handTo ?? 0) - (up.handFrom ?? 0))} in hand.`,
      },
      {
        question: "Is the hike on CTC or on fixed pay?",
        answer:
          "Check your letter: a hike on fixed pay leaves out variable pay and bonuses, so the CTC rises by less. Enter the amount your letter uses, a year's CTC or a month's pay.",
      },
    ],
    sources: IN_SOURCES,
  };
}

// Where the build writes each page, under public/: beside the pay amount pages, at their rewritten address.
export function inLabourFile(kind: InLabourKind): string {
  return `_l/p/en/salary/${IN_LABOUR_SLUG[kind]}.html`;
}

// The route each page reports to analytics, as the in-hand pages name theirs (salary-lpa.tsx).
const ROUTE = "/salary-to-hourly-calculator/[amount]";

function Input({ field }: { field: Field }): Html {
  if (field.type === "select")
    return (
      <label>
        {field.label}
        <select name={field.name}>
          {(field.options ?? []).map(([value, text]) =>
            value === field.value ? (
              <option value={value} selected>
                {text}
              </option>
            ) : (
              <option value={value}>{text}</option>
            ),
          )}
        </select>
      </label>
    );
  if (field.type === "int")
    return (
      <label>
        {field.label}
        <input
          name={field.name}
          type="number"
          inputmode="numeric"
          min="0"
          max={String(field.max ?? 99)}
          value={field.value}
        />
      </label>
    );
  return (
    <label>
      {field.label}
      <input name={field.name} inputmode="decimal" autocomplete="off" value={field.value} />
    </label>
  );
}

export async function renderInLabour(
  kind: InLabourKind,
  assets: LeanAssets,
  script: string,
): Promise<string> {
  const path = inLabourPath(kind);
  const meta = IN_LABOUR_META[kind];
  const w = words(kind);
  const [t, shell] = await Promise.all([
    loadMessages(LOCALE, "salaryCalculator"),
    shellWords(LOCALE),
  ]);
  const metadata = await withRootMetadata(
    LOCALE,
    pageMetadata({
      title: meta.title,
      absoluteTitle: true,
      description: meta.description,
      path,
      locale: LOCALE,
      locales: [LOCALE],
    }),
  );
  const app = freeToolJsonLd(
    { name: `${meta.link} by ${BRAND.name}`, path, description: meta.description },
    appUrl(),
    LOCALE,
  );
  const example = inLabourResult(
    kind,
    Object.fromEntries(w.fields.map((field) => [field.name, field.value])),
  );
  if (!example) throw new Error(`India calculator ${kind}: the example has no result`);
  const groups: Field[][] = [];
  for (const field of w.fields) {
    const last = groups[groups.length - 1];
    if (last && last.length < 3) last.push(field);
    else groups.push([field]);
  }
  const others = IN_LABOUR_KINDS.filter((other) => other !== kind);

  const main = (
    <Fragment>
      <header class="h">
        <p>{w.eyebrow}</p>
        <h1>{w.h1}</h1>
        <p class="l">{w.lead}</p>
        <p>{C.updated}</p>
      </header>
      <div class="w">
        <div class="k">
          <div>
            <form id={IN_LABOUR_FORM_ID[kind]} data-e={C.empty}>
              {groups.map((group) => (
                <div class="g3">
                  {group.map((field) => (
                    <Input field={field} />
                  ))}
                </div>
              ))}
              <section aria-live="polite">
                <h2>{C.result}</h2>
                <output>
                  <dl>
                    {IN_LABOUR_ROWS[kind].map((row) => (
                      <div>
                        <dt>{w.rows[row] ?? row}</dt>
                        <dd data-k={row}>{example.rows[row] ?? ""}</dd>
                      </div>
                    ))}
                  </dl>
                  <p>{example.note}</p>
                </output>
              </section>
            </form>
          </div>
        </div>
        <hr />
        <section class="f gd">
          <h2>{w.exampleTitle}</h2>
          <ol>
            {w.example.map((line) => (
              <li>{line}</li>
            ))}
          </ol>
        </section>
        <hr />
        <section class="f g1 gw">
          <h2>{w.rulesTitle}</h2>
          <table>
            <tr>
              {w.rulesHead.map((cell) => (
                <th>{cell}</th>
              ))}
            </tr>
            {w.rules.map((row) => (
              <tr>
                {row.map((cell) => (
                  <td>{cell}</td>
                ))}
              </tr>
            ))}
          </table>
        </section>
        <hr />
        <section class="f q">
          <h2>{C.questions}</h2>
          <div>
            {w.faq.map((item) => (
              <details>
                <summary>{item.question}</summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
        <hr />
        <section class="f n">
          <h2>{C.more}</h2>
          <ul>
            {others.map((other) => (
              <li>
                <a href={IN_LABOUR_SLUG[other]}>{IN_LABOUR_META[other].link}</a>
              </li>
            ))}
            <li>
              <a href={IN_HAND_HUB_PATH}>{IN_HAND_LINK}</a>
            </li>
            {kind === "hike" ? (
              <li>
                <a href={lpaPath(12)}>{C.lpa}</a>
              </li>
            ) : null}
            <li>
              <a href={SEO_PATHS.salaryCalculator}>{C.hub}</a>
            </li>
          </ul>
          <h3>{C.sources}</h3>
          <ul>
            {w.sources.map((source) => (
              <li>
                <a href={source.href} rel="noopener">
                  {source.text}
                </a>
              </li>
            ))}
          </ul>
        </section>
        <hr />
      </div>
      <section class="cs">
        <div>
          <img
            src={assets.otto.read ?? ""}
            alt={t.closing.otto}
            width="144"
            height="144"
            loading="lazy"
          />
          <h2>{t.closing.title}</h2>
          <a class="b g" href={ROUTES.dashboardJobs}>
            {t.closing.cta}
          </a>
          <p>{t.closing.note}</p>
        </div>
      </section>
    </Fragment>
  );

  return Document({
    locale: LOCALE,
    head: headTags({ meta: metadata, assets, scripts: [script], jsonLd: [app] }),
    route: ROUTE,
    words: shell,
    languages: [{ locale: LOCALE, href: path }],
    children: main,
  });
}
