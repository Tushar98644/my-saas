import { describe, expect, it } from "vitest";
import {
  checkedPay,
  convertPay,
  currencyOfCode,
  currencyOfCountry,
  currencyPart,
  isOteCode,
  withOte,
  decodePay,
  encodePay,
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
    ["from", "Salary from €45.000 per year"],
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
    [
      "minimum (EU directive)",
      "For this role, the minimum gross annual base salary is EUR 32,480.",
    ],
    ["Mindestgehalt", "Das jährliche Bruttomindestgehalt für diese Position beträgt 34.160 EUR."],
    [
      "variable pay",
      "Performance-based variable (30%): EUR 10,800 gross annually, paid quarterly.",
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
    expect(payFromFields({ min: 100000, max: null, currency: "USD", period: "year" })).toBeNull();
    expect(payFromFields({ min: 100000, max: 90000, currency: "USD", period: "year" })).toBeNull();
    expect(payFromFields({ min: 100000, max: 110000, currency: "XYZ", period: "year" })).toBeNull();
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
