import { describe, expect, it } from "vitest";
import {
  checkedPay,
  convertPay,
  currencyOfCode,
  currencyOfCountry,
  currencyPart,
  isFromCode,
  isOteCode,
  jobPay,
  withOte,
  decodePay,
  encodePay,
  PAY_FROM,
  payCodeOf,
  payFromFields,
  payFromText,
  periodFrom,
  periodOfCode,
  type Pay,
} from "./pay";

const pay = (currency: string, period: Pay["period"], min: number, max = min): Pay => ({
  currency,
  period,
  min,
  max,
});
const from = (currency: string, period: Pay["period"], min: number): Pay => ({
  ...pay(currency, period, min),
  from: true,
});

describe("payFromText", () => {
  it.each<[string, string, Pay]>([
    [
      "The base salary range for this role is $150,000 - $190,000.",
      "US",
      pay("USD", "year", 150_000, 190_000),
    ],
    ["US Base Salary Range\n$150,000—$200,000 USD", "US", pay("USD", "year", 150_000, 200_000)],
    ["Compensation: $120K – $150K • 0.5% – 1.0% equity", "*", pay("USD", "year", 120_000, 150_000)],
    ["Pay: $25 - $35 per hour", "US", pay("USD", "hour", 25, 35)],
    ["Hourly rate: $22.50–$28.75/hr", "US", pay("USD", "hour", 22.5, 28.75)],
    ["Salary: £45,000 - £55,000 per annum", "GB", pay("GBP", "year", 45_000, 55_000)],
    ["Salary: £45k-£55k + benefits", "GB", pay("GBP", "year", 45_000, 55_000)],
    ["Gehalt: 65.000 – 80.000 € brutto/Jahr", "DE", pay("EUR", "year", 65_000, 80_000)],
    [
      "Das Gehalt liegt zwischen 4.000 € und 5.000 € brutto pro Monat.",
      "DE",
      pay("EUR", "month", 4_000, 5_000),
    ],
    ["Vergütung: 18,50 € - 21,00 € pro Stunde", "DE", pay("EUR", "hour", 18.5, 21)],
    ["Salaire : 45 k€ - 55 k€ par an", "FR", pay("EUR", "year", 45_000, 55_000)],
    ["Rémunération : entre 50 000 € et 60 000 € annuel", "FR", pay("EUR", "year", 50_000, 60_000)],
    ["Salario: 30.000 - 38.000 EUR brutos anuales", "ES", pay("EUR", "year", 30_000, 38_000)],
    ["Stipendio: RAL 35.000 - 42.000 €", "IT", pay("EUR", "year", 35_000, 42_000)],
    ["Salaris: €3.500 - €4.500 bruto per maand", "NL", pay("EUR", "month", 3_500, 4_500)],
    ["Salary: CHF 120'000 - 140'000", "CH", pay("CHF", "year", 120_000, 140_000)],
    ["Lön: 45 000 - 55 000 kr i månaden", "SE", pay("SEK", "month", 45_000, 55_000)],
    ["Wynagrodzenie: 15 000 - 20 000 PLN miesięcznie", "PL", pay("PLN", "month", 15_000, 20_000)],
    ["Monthly pay: 25 000 CZK to 35 000 CZK", "CZ", pay("CZK", "month", 25_000, 35_000)],
    ["Salary: ₹12 - 18 LPA", "IN", pay("INR", "year", 1_200_000, 1_800_000)],
    ["CTC: 12-18 LPA", "IN", pay("INR", "year", 1_200_000, 1_800_000)],
    ["年収600万円～900万円", "JP", pay("JPY", "year", 6_000_000, 9_000_000)],
    ["연봉 5,000만원 ~ 7,000만원", "KR", pay("KRW", "year", 50_000_000, 70_000_000)],
    ["Salário: R$ 8.000 a R$ 12.000 por mês", "BR", pay("BRL", "month", 8_000, 12_000)],
    ["Salary range: $140,000 - $160,000 CAD", "CA", pay("CAD", "year", 140_000, 160_000)],
    ["The salary range is $110,000 - $130,000.", "CA", pay("CAD", "year", 110_000, 130_000)],
    ["Salary: €50-60k", "DE", pay("EUR", "year", 50_000, 60_000)],
    ["Salary: €65,000 per year", "IE", pay("EUR", "year", 65_000)],
    ["Base salary: $120,000; OTE: $200,000", "US", pay("USD", "year", 120_000)],
    ["Salary Range: $24.11 - $29.50", "US", pay("USD", "hour", 24.11, 29.5)],
    ["Entgeltgruppe TVöD: 3.589 € - 4.163 €", "DE", pay("EUR", "month", 3_589, 4_163)],
    ["Een salaris tussen € 2770 en € 3590 bruto", "NL", pay("EUR", "month", 2_770, 3_590)],
    ["Salary: £45,000 - £55,000per annum", "GB", pay("GBP", "year", 45_000, 55_000)],
    ["The salary is budgeted at $90,000 - $110,000", "US", pay("USD", "year", 90_000, 110_000)],
    ["Pay Rate: £17 per hour Shift Length: 10 - 12 hours", "GB", pay("GBP", "hour", 17)],
    ["Working in Québec. Wage: $23.22 - $29.03", "", pay("CAD", "hour", 23.22, 29.03)],
    [
      "1. Ausbildungsjahr: 1.200 €\n2. Ausbildungsjahr: 1.325 €",
      "DE",
      pay("EUR", "month", 1_200, 1_325),
    ],
    [
      "On-target earnings of $135,000 - $180,000 a year",
      "US",
      { ...pay("USD", "year", 135_000, 180_000), ote: true },
    ],
    ["Salary from €45.000 per year", "IE", from("EUR", "year", 45_000)],
    [
      "Das jährliche Bruttomindestgehalt für diese Position beträgt 34.160 EUR.",
      "AT",
      from("EUR", "year", 34_160),
    ],
    ["1.122 € pro Monat im 1. Ausbildungsjahr", "DE", from("EUR", "month", 1_122)],
    ["Pay: $24.81/hr. to $25.84/hr. DOE", "US", pay("USD", "hour", 24.81, 25.84)],
    [
      "Salaris tussen €3.589,- en €4.895,- op basis van 36 uur per week",
      "NL",
      pay("EUR", "month", 3_589, 4_895),
    ],
    ["Pay rate: $18+ an hour", "US", from("USD", "hour", 18)],
    ["Pay: technician $18/hour, analyst $24/hour", "US", from("USD", "hour", 18)],
    ["Salary: $180K - $220K OTE", "US", { ...pay("USD", "year", 180_000, 220_000), ote: true }],
    ["Pay: $21.00/hr\nEarn a $100 Hiring Bonus when you join!", "US", pay("USD", "hour", 21)],
    ["Benefits: Store discount Wage: $18.50/hour", "CA", pay("CAD", "hour", 18.5)],
    ["Compensation\n$22.50 per hour", "US", pay("USD", "hour", 22.5)],
    ["Salary Range\n$\n70,304\n-\n$74,664", "US", pay("USD", "year", 70_304, 74_664)],
    [
      "Salary: between CAD $47,544 and CAD $68,329 per year",
      "CA",
      pay("CAD", "year", 47_544, 68_329),
    ],
    ["£13.95 per hour, £27,202 per annum. Pay weekly", "GB", pay("GBP", "hour", 13.95)],
    ["Salaris van €4.750- tot €6.000,- per maand", "NL", pay("EUR", "month", 4_750, 6_000)],
    ["Marktconform salaris (€3.350 - …)", "NL", from("EUR", "month", 3_350)],
    ["Pay range: Minimum: $26.82 Maximum: $41.57", "US", pay("USD", "hour", 26.82, 41.57)],
    ["Hourly Pay: $24.50 hourly up to $80,000 annually", "US", from("USD", "hour", 24.5)],
    ["Compensation:\n$130 per day\n$150 per day (with a degree)", "US", from("USD", "day", 130)],
    [
      "Base Salary: $75,000-$95,000/yr DOE. Total Compensation Potential: $150,000-$300,000",
      "US",
      pay("USD", "year", 75_000, 95_000),
    ],
    ["Gross monthly salary: EUR 4300. Annual bonus of up to 10%", "LV", pay("EUR", "month", 4_300)],
    ["Minimum Salary:\nzł182,004 Annual", "PL", from("PLN", "year", 182_004)],
    ["Fourchette de salaire\n> 50 K€", "FR", from("EUR", "year", 50_000)],
    ["Salary: $80,000.00-$90,000.00 + DOE", "US", pay("USD", "year", 80_000, 90_000)],
    [
      "Rémunération fixe : 1 897,35 € brut mensuel Rémunération variable : +10%",
      "FR",
      pay("EUR", "month", 1_897.35),
    ],
    ["Gross Weekly Rate: $51hr", "US", pay("USD", "hour", 51)],
    ["Hourly rate: $30.00 per hour and up", "US", from("USD", "hour", 30)],
    ["Work from home role, pay $25 per hour", "US", pay("USD", "hour", 25)],
    [
      "Pay: £14.80 per hour whilst in training then £17.39 per hour",
      "GB",
      pay("GBP", "hour", 17.39),
    ],
    ["Retribuzione lorda annua non inferiore a € 38.145,83", "IT", from("EUR", "year", 38_145.83)],
  ])("%s", (text, places, expected) => {
    expect(payFromText(text, places)).toEqual(expected);
  });

  it("joins pay zones in one currency into one range", () => {
    const text = [
      "Salary ranges by location:",
      "Zone 1: $150,000 - $180,000",
      "Zone 2: $135,000 - $162,000",
    ].join("\n");
    expect(payFromText(text, "US")).toEqual(pay("USD", "year", 135_000, 180_000));
  });

  it("reads a post that has no line breaks", () => {
    const filler = "You will help our guests and keep the shop floor tidy every day. ".repeat(20);
    const post = `${filler}Compensation: $19.50 - $23.00 per hour. ${filler}Get a $500 referral bonus. ${filler}`;
    expect(payFromText(post, "US")).toEqual(pay("USD", "hour", 19.5, 23));
    expect(payFromText(`${filler}Earn a $500 sign-up bonus. ${filler}`, "US")).toBeNull();
  });

  it("settles a dollar by who posted the job", () => {
    const text = "Pay range: $18.90 - $19.90 per hour";
    const canada = pay("CAD", "hour", 18.9, 19.9);
    const store = { company: "The Home Depot Canada", location: "Kamloops store" };
    expect(payFromText(text, "", store)).toEqual(canada);
    expect(payFromText(text, "US CA", { company: "COBS", location: "Surrey, BC, CA" })).toEqual(
      canada,
    );
    expect(payFromText(text, "US", { company: "Acme", location: "Austin, TX" })).toEqual(
      pay("USD", "hour", 18.9, 19.9),
    );
  });

  it.each([
    ["401k", "We offer a 401k with a 4% match and a competitive salary."],
    ["401(k)", "Benefits: 401(k) match, salary paid twice a month."],
    ["employees", "Join 10,000 employees in 40 countries. Salary: competitive."],
    ["funding", "We raised $5M in seed funding. Salary range: competitive."],
    ["series", "Backed by $120M Series C. Compensation: DOE."],
    ["phone", "Call +1 (415) 555-0100 to talk about pay."],
    ["phone 2", "Questions about compensation? 1-800-555-1234"],
    ["years", "Salary bands were updated 2023 - 2024."],
    ["years of experience", "5 - 7 years of experience; salary $ competitive"],
    ["learning budget", "Perks: a $2,000 learning budget and a home office stipend of $500."],
    ["stipend", "Compensation includes a $1,500 annual stipend."],
    ["bonus", "Salary plus a signing bonus of $10,000"],
    ["up to", "Salary: up to £60,000"],
    ["no currency", "Salary: 120,000 - 150,000"],
    ["no pay word", "$120,000 - $150,000"],
    ["wide range", "Salary range: $50,000 - $250,000"],
    ["revenue", "Pay: $10M - $20M ARR business"],
    ["ARR after", "Sales comp: $100,000 - $150,000 ARR quota"],
    ["peso dollar", "Salario: $25,000 - $30,000 mensuales"],
    ["yen unknown", "Salary: ¥500,000 - ¥700,000"],
    ["ambiguous small", "Salary: $3,000 - $4,000"],
    ["percent", "Salary increase: 3% - 5% per year"],
    ["equity only", "Compensation: 0.5% - 1% equity"],
    ["PHP word", "PHP developer salary 120.000 - 150.000 per month"],
    ["monthly yearly mix", "Salary $120,000 - $150,000 paid monthly"],
    ["overtime", "Pay: overtime at $32 per hour"],
    ["an average", "The 2025 average salary was $313,350"],
    ["a top seller's pay", "Pay: top performers earn from $150,000 a year"],
    ["pay for a piece", "Pay: $35 per session"],
    ["two weeks' pay", "Salary: $2,000 - $2,400 bi-weekly"],
    [
      "variable pay",
      "Performance-based variable (30%): EUR 10,800 gross annually, paid quarterly.",
    ],
    ["an unknown unit", "Compensation: $45 per sit"],
    ["half a number", "Salary Range: $99, 782 - $124,727"],
    ["a hiring bonus", "Earn a $100 Hiring Bonus when you join our family of great pay"],
    ["a first month's bonus", "We pay you weekly. $50 welcome bonus after your first month"],
    ["a shift differential", "Pay: weekend shifts receive a $4.00 per hour differential"],
    [
      "an average of earnings",
      "Pay: contractors typically earn the equivalent of $25–$35 per hour",
    ],
    ["pay with tips", "Excellent pay, for every hour worked ($43-57/h including tips)"],
    ["pay per visit", "Pay Per Visit/Unit Rate $33.00 - $47.00"],
    ["pay per draw", "Pay: $50 base rate per completed draw"],
    ["a food budget", "Great pay and a $50 a day food delivery budget"],
    ["insurance", "Pay and medical: employee coverage starting at $30 per week"],
    ["the minimum wage of the law", "Pay is never below the federal minimum of $7.25 per hour"],
    ["less than a year's pay", "Salary Range: 2,000 - 2,500 USD (gross, annually)"],
    ["a work trial", "Great pay. Paid work trial (2–5 days, $500/day, travel covered)"],
    ["a meal allowance", "Pay: £10 on shift meal allowance per hour"],
    ["a number in pieces", "The salary range is $\n105\n,\n2\n00 - $\n150\n,000 per year"],
    ["pay for training", "Pay rate during training of $14.04 per hour"],
    ["what the best reach", "Our compensation: top sellers reach $130k a year"],
    [
      "a range the employer disowns",
      "The pay range provided is not indicative of our actual pay range. Pay: $20 - $30 per hour",
    ],
  ])("leaves out %s", (_, text) => {
    expect(payFromText(text, text.includes("mensuales") ? "MX" : "US")).toBeNull();
  });
});

describe("source fields", () => {
  it("reads each source's salary fields", () => {
    expect(
      payFromFields({ min: 120000, max: 150000, currency: "usd", period: "per-year-salary" }),
    ).toEqual(pay("USD", "year", 120_000, 150_000));
    expect(
      payFromFields({ min: "50000.0", max: "60000", currency: "EUR", period: "1 YEAR" }),
    ).toEqual(pay("EUR", "year", 50_000, 60_000));
    expect(payFromFields({ min: 20, max: 25, currency: "GBP", period: "per-hour-wage" })).toEqual(
      pay("GBP", "hour", 20, 25),
    );
    expect(
      payFromFields({ min: 50000, max: 60000, currency: "USD", period: "one-time" }),
    ).toBeNull();
    expect(payFromFields({ min: 2000, max: 2500, currency: "USD", period: "BW" })).toBeNull();
    expect(payFromFields({ min: 0, max: 0, currency: "USD", period: "year" })).toBeNull();
    expect(payFromFields({ min: 100000, max: null, currency: "USD", period: "year" })).toEqual(
      from("USD", "year", 100_000),
    );
    expect(payFromFields({ min: null, max: 100000, currency: "USD", period: "year" })).toBeNull();
    expect(payFromFields({ min: 100000, max: 90000, currency: "USD", period: "year" })).toBeNull();
    expect(payFromFields({ min: 100000, max: 110000, currency: "XYZ", period: "year" })).toBeNull();
  });

  it("keep a floor only while the post states no range", () => {
    const floor = from("USD", "year", 90_000);
    expect(jobPay(floor, "Salary: $90,000 - $110,000 a year", "US")).toEqual(
      pay("USD", "year", 90_000, 110_000),
    );
    expect(jobPay(floor, "Salary from $80,000 a year", "US")).toEqual(floor);
    expect(jobPay(null, "Salary: $90,000 - $110,000 a year", "US")).toBeNull();
    expect(jobPay(undefined, "Salary: $90,000 - $110,000 a year", "US")?.max).toBe(110_000);
  });

  it("names periods", () => {
    expect(periodFrom("PA")).toBe("year");
    expect(periodFrom("PH")).toBe("hour");
    expect(periodFrom("monthly")).toBe("month");
    expect(periodFrom("biweekly")).toBeNull();
    expect(periodFrom("WC")).toBeNull();
  });

  it("rejects implausible amounts", () => {
    expect(checkedPay(pay("USD", "year", 500, 600))).toBeNull();
    expect(checkedPay(pay("USD", "year", 5_000_000, 6_000_000))).toBeNull();
    expect(checkedPay(pay("USD", "month", 120_000, 150_000))).toBeNull();
    expect(checkedPay(pay("USD", "hour", 900, 1000))).toBeNull();
  });
});

describe("stored forms", () => {
  it("round-trips the cold text and the scan code", () => {
    const values = [
      pay("USD", "year", 120_000, 150_000),
      pay("EUR", "hour", 18.5, 21),
      pay("JPY", "month", 300_000),
    ];
    for (const value of values) {
      expect(decodePay(encodePay(value))).toEqual(value);
      const code = payCodeOf(value);
      expect(currencyOfCode(code)).toBe(value.currency);
      expect(periodOfCode(code)).toBe(value.period);
    }
    expect(encodePay(pay("USD", "year", 120_000, 150_000))).toBe("USDy120000-150000");
    expect(encodePay(null)).toBe("");
    expect(decodePay("")).toBeNull();
    expect(decodePay("XXXy1")).toBeNull();
    expect(payCodeOf(null)).toBe(0);
  });
});

describe("on-target earnings and other currencies", () => {
  it("keeps the OTE mark through the stored forms and the scan's code", () => {
    const ote: Pay = { ...pay("USD", "year", 120_000, 240_000), ote: true };
    expect(encodePay(ote)).toBe("USDy120000-240000o");
    expect(decodePay("USDy120000-240000o")).toEqual(ote);
    const code = payCodeOf(ote);
    expect(isOteCode(code)).toBe(true);
    expect(currencyOfCode(code)).toBe("USD");
    expect(periodOfCode(code)).toBe("year");
    expect(currencyPart(code)).toBe(currencyPart(payCodeOf(pay("USD", "year", 1, 1))));
    expect(isOteCode(payCodeOf(pay("USD", "year", 1, 1)))).toBe(false);
  });

  it("marks a board's salary fields as OTE when the post says so", () => {
    const base = pay("USD", "year", 120_000, 240_000);
    expect(withOte(base, "OTE of $120,000 - $240,000, uncapped")?.ote).toBe(true);
    expect(withOte(base, "On-target earnings include commission")?.ote).toBe(true);
    expect(withOte(base, "Base + commission")?.ote).toBe(true);
    expect(withOte(base, "We value remote work and quote accurately.")?.ote).toBeUndefined();
    expect(withOte(null, "OTE")).toBeNull();
  });

  it("keeps a floor's mark apart from the currency and the OTE mark", () => {
    const floor = from("RUB", "month", 40_000);
    expect(encodePay(floor)).toBe("RUBm40000f");
    expect(decodePay("RUBm40000f")).toEqual(floor);
    expect(decodePay("USDy90000fo")).toEqual({ ...from("USD", "year", 90_000), ote: true });
    const code = payCodeOf(floor);
    expect([isFromCode(code), isOteCode(code), currencyOfCode(code)]).toEqual([true, false, "RUB"]);
    expect(isFromCode(payCodeOf(pay("RUB", "month", 1, 1)) | PAY_FROM)).toBe(true);
  });

  it("converts at the fixed rates and knows each country's currency", () => {
    expect(convertPay(100, "USD", "USD")).toBe(100);
    expect(convertPay(79, "GBP", "USD")).toBeCloseTo(100);
    expect(convertPay(1, "XXX", "USD")).toBeNull();
    expect(currencyOfCountry("GB")).toBe("GBP");
    expect(currencyOfCountry("DE")).toBe("EUR");
    expect(currencyOfCountry("US")).toBe("USD");
    expect(currencyOfCountry("ZZ")).toBeNull();
  });
});
