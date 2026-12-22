// A job's pay range, read once at ingest (normalize.ts): from the source's own salary fields when its API has them,
// else from the post's text by a strict reader. Precision over recall: a wrong number is worse than none, so
// anything ambiguous (no currency, an unknown period, "up to", a bonus, funding, a far too wide range) is left out.
// Amounts stay in the currency and period the post gives; nothing here converts between currencies.

export const PAY_PERIODS = ["year", "month", "week", "day", "hour"] as const;
export type PayPeriod = (typeof PAY_PERIODS)[number];
// ote: the range is on-target earnings (base plus commission), not a salary; shown, never in a median.
export type Pay = { min: number; max: number; currency: string; period: PayPeriod; ote?: boolean };

// A yearly figure: 12 months, 52 weeks, 260 working days, 2,080 working hours.
export const PER_YEAR: Record<PayPeriod, number> = {
  year: 1,
  month: 12,
  week: 52,
  day: 260,
  hour: 2080,
};

// Append only: the job scan keeps a currency as its place here (payCodeOf).
export const PAY_CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "CAD",
  "AUD",
  "NZD",
  "CHF",
  "SEK",
  "NOK",
  "DKK",
  "PLN",
  "CZK",
  "HUF",
  "RON",
  "BGN",
  "INR",
  "JPY",
  "KRW",
  "SGD",
  "HKD",
  "CNY",
  "BRL",
  "MXN",
  "ZAR",
  "ILS",
  "AED",
  "TRY",
  "PHP",
  "IDR",
  "MYR",
  "THB",
  "VND",
  "NGN",
  "KES",
  "EGP",
  "CLP",
  "COP",
  "PEN",
  "TWD",
  "SAR",
  "UAH",
  "ISK",
  "RUB",
] as const;
const CURRENCY_INDEX = new Map<string, number>(PAY_CURRENCIES.map((code, i) => [code, i]));
export const isPayCurrency = (code: string) => CURRENCY_INDEX.has(code);

// Roughly how many units a US dollar buys (2026): to tell a salary from a slip, and for the salaries page's one
// cross-country comparison (convertPay), labelled with PAY_RATES_AS_OF.
export const PAY_RATES_AS_OF = "2026";
const PER_USD: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  CAD: 1.37,
  AUD: 1.52,
  NZD: 1.68,
  CHF: 0.88,
  SEK: 10.5,
  NOK: 10.7,
  DKK: 6.9,
  PLN: 4,
  CZK: 23,
  HUF: 360,
  RON: 4.6,
  BGN: 1.8,
  INR: 84,
  JPY: 150,
  KRW: 1380,
  SGD: 1.34,
  HKD: 7.8,
  CNY: 7.2,
  BRL: 5.5,
  MXN: 18,
  ZAR: 18,
  ILS: 3.7,
  AED: 3.67,
  TRY: 34,
  PHP: 57,
  IDR: 16_000,
  MYR: 4.5,
  THB: 35,
  VND: 25_000,
  NGN: 1_600,
  KES: 130,
  EGP: 49,
  CLP: 950,
  COP: 4_100,
  PEN: 3.75,
  TWD: 32,
  SAR: 3.75,
  UAH: 41,
  ISK: 138,
  RUB: 80,
};

// An amount in another currency at PER_USD's fixed rates; null for a currency it doesn't know.
export function convertPay(value: number, from: string, to: string): number | null {
  const a = PER_USD[from];
  const b = PER_USD[to];
  return a && b ? (value / a) * b : null;
}

const EURO_COUNTRIES = new Set(
  "AT BE CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES HR".split(" "),
);
// A country's own currency, when the pay reader knows it: "GB" is GBP, "DE" is EUR.
export function currencyOfCountry(country: string): string | null {
  if (EURO_COUNTRIES.has(country)) return "EUR";
  return PAY_CURRENCIES.find((code) => code !== "EUR" && code.startsWith(country)) ?? null;
}

// A year's pay between these (in dollars, roughly) is a salary; outside them it's a slip, a budget or funding.
const YEAR_FLOOR_USD = 1_500;
const YEAR_CEILING_USD = 1_500_000;
// Per period, the most one unit pays (in dollars, roughly): a yearly range near a "monthly" word is no monthly pay.
const UNIT_CEILING_USD: Record<PayPeriod, number> = {
  year: YEAR_CEILING_USD,
  month: 60_000,
  week: 15_000,
  day: 4_000,
  hour: 500,
};
// With no period named, a range reads as yearly only from here up (a smaller one may be monthly or hourly).
const BARE_YEAR_FLOOR_USD = 25_000;
// The top of a range at most this many times its bottom.
const MAX_SPREAD = 4;

const round2 = (value: number) => Math.round(value * 100) / 100;

export const yearlyOf = (value: number, period: PayPeriod) => value * PER_YEAR[period];

// A checked pay range, or null: a known currency, min <= max, not too wide, a plausible yearly amount.
export function checkedPay(pay: {
  min: number;
  max: number;
  currency: string;
  period: PayPeriod;
}): Pay | null {
  const rate = PER_USD[pay.currency];
  const min = round2(pay.min);
  const max = round2(pay.max);
  if (!rate || !Number.isFinite(min) || !Number.isFinite(max) || min <= 0 || max < min) return null;
  if (max > min * MAX_SPREAD) return null;
  const low = yearlyOf(min, pay.period) / rate;
  const high = yearlyOf(max, pay.period) / rate;
  if (low < YEAR_FLOOR_USD || high > YEAR_CEILING_USD) return null;
  if (max / rate > UNIT_CEILING_USD[pay.period]) return null;
  return { min, max, currency: pay.currency, period: pay.period };
}

// ---- Source fields: numbers or numeric strings, an ISO code, a period word.

const amountOf = (value: unknown): number | null => {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string" || !/^\s*\d+(?:\.\d+)?\s*$/.test(value)) return null;
  return Number(value);
};

// "per-year-salary", "1 YEAR", "annually", "PA", "hour"...: the period a source's field names, or null.
export function periodFrom(value: unknown): PayPeriod | null {
  if (typeof value !== "string") return null;
  const text = value.trim().toLowerCase();
  if (/bi-?week|fortnight|semi-?month|twice/.test(text)) return null;
  if (/^(?:1 )?(?:year|yr)|year|annual|annum|^pa$|^yearly$/.test(text)) return "year";
  if (/month|^pm$/.test(text)) return "month";
  if (/week|^pw$/.test(text)) return "week";
  if (/(?:^|\W)day|daily|^pd$/.test(text)) return "day";
  if (/hour|^ph$/.test(text)) return "hour";
  return null;
}

// A source's own salary fields as a checked range: both ends given (or one end equal to the other), a currency and
// a period it names.
export function payFromFields(fields: {
  min?: unknown;
  max?: unknown;
  currency?: unknown;
  period?: unknown;
}): Pay | null {
  const min = amountOf(fields.min);
  const max = amountOf(fields.max);
  const currency = typeof fields.currency === "string" ? fields.currency.trim().toUpperCase() : "";
  const period = periodFrom(fields.period);
  if (min === null || max === null || !period || !isPayCurrency(currency)) return null;
  return checkedPay({ min, max, currency, period });
}

// ---- Stored forms.

const PERIOD_LETTER: Record<PayPeriod, string> = {
  year: "y",
  month: "m",
  week: "w",
  day: "d",
  hour: "h",
};
const LETTER_PERIOD = new Map(Object.entries(PERIOD_LETTER).map(([p, l]) => [l, p as PayPeriod]));

// "USDy120000-150000" (one amount when min = max); "" for none. Kept with the job's cold fields (packs.ts).
// "USDy120000-150000" (one amount when min = max), "o" after on-target earnings; "" for none.
export function encodePay(pay: Pay | null): string {
  if (!pay) return "";
  const head = `${pay.currency}${PERIOD_LETTER[pay.period]}${pay.min}`;
  return (pay.max === pay.min ? head : `${head}-${pay.max}`) + (pay.ote ? "o" : "");
}

export function decodePay(text: string | null | undefined): Pay | null {
  const match = /^([A-Z]{3})([ymwdh])(\d+(?:\.\d+)?)(?:-(\d+(?:\.\d+)?))?(o)?$/.exec(text ?? "");
  if (!match || !isPayCurrency(match[1]!)) return null;
  const min = Number(match[3]);
  const pay: Pay = {
    currency: match[1]!,
    period: LETTER_PERIOD.get(match[2]!)!,
    min,
    max: match[4] === undefined ? min : Number(match[4]),
  };
  if (match[5]) pay.ote = true;
  return pay;
}

// The scan's pay code: (currency place + 1) << 3 | period place, with PAY_OTE for on-target earnings; 0 for none.
export const PAY_OTE = 1 << 15;
export function payCodeOf(pay: Pay | null): number {
  if (!pay) return 0;
  const currency = CURRENCY_INDEX.get(pay.currency);
  if (currency === undefined) return 0;
  return ((currency + 1) << 3) | PAY_PERIODS.indexOf(pay.period) | (pay.ote ? PAY_OTE : 0);
}

// The currency part of a pay code (its place + 1), without the OTE mark.
export const currencyPart = (code: number): number => (code & (PAY_OTE - 1)) >> 3;
export const isOteCode = (code: number): boolean => (code & PAY_OTE) !== 0;
export const currencyOfCode = (code: number): string | null =>
  code === 0 ? null : (PAY_CURRENCIES[currencyPart(code) - 1] ?? null);
export const periodOfCode = (code: number): PayPeriod => PAY_PERIODS[code & 7] ?? "year";

// A sales post's range from the board's salary fields is often on-target earnings: marked when the post says so.
const OTE_WORDS =
  /(?<![A-Za-z])(?:OTE|on[- ]target[- ](?:earnings?|compensation|comp|pay|income)|uncapped commissions?|commission[- ](?:based|only)|base (?:\+|plus|and) commissions?)(?![A-Za-z])/i;

export const saysOte = (text: string): boolean => OTE_WORDS.test(text);

export function withOte(pay: Pay | null, text: string): Pay | null {
  return pay && saysOte(text) ? { ...pay, ote: true } : pay;
}

// ---- The post's text.

// Dollar forms ("$" alone is settled by the line and the job's places), other signs, then ISO codes and local words.
const DOLLARS = String.raw`(?<![A-Za-z])(?:US|CA|C|AU|A|NZ|S|HK|MX|R|NT)\$|\$`;
const SIGNS = String.raw`€|£|₹|¥|₩|₪|₺|₱|₦|₫|₴|฿`;
// Codes that are also words ("PHP developer", "TRY", "PEN test") count only after an amount.
const WORD_CODES = new Set(["PHP", "TRY", "PEN", "SAR", "RON", "COP", "ISK"]);
const codes = (all: boolean) =>
  String.raw`(?<![A-Za-z])(?:${PAY_CURRENCIES.filter((code) => all || !WORD_CODES.has(code)).join("|")}|RMB|NIS|Rs|Rp|RM|kr|zł|Kč|Ft|lei|[Ee]uros?|EUROS?)(?![A-Za-z])\.?`;
const CODES = codes(false);
const POST_CODES = codes(true);
const NUM = String.raw`(?<![\d.,'’])(?<num>\d{1,3}(?:[,.'’\u00a0\u202f\u2009 ]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)(?!\d)(?![.,'’]\d)`;
const MULT = String.raw`(?:\s?(?<mult>[kK](?![A-Za-z])|[Tt]sd\.?|TSD|thousand|万|만|lakhs?|lacs?|LPA|L(?![A-Za-z])))?`;
// Never millions, billions, crores or percentages.
const NOT_AFTER = String.raw`(?![A-Za-z\d])(?!\s?(?:[Mm]illions?|M(?![A-Za-z])|mn|mln|Mio|Mrd|[Bb]n|[Bb]illions?|B(?![A-Za-z])|bln|%|[Cc]r(?![A-Za-z])|[Cc]rores?))`;
const AMOUNT = new RegExp(
  String.raw`(?:(?<pre>${DOLLARS}|${SIGNS}|${CODES})\s?)?${NUM}${MULT}(?:\s?(?<post>${DOLLARS}|${SIGNS}|${POST_CODES}|円|元|원))?${NOT_AFTER}`,
  "gu",
);

const SEPARATOR =
  /^\s*(?:-|–|—|‒|−|~|～|〜|to|bis|à|a|até|tot|till?|and|und|et|e|y|og|och|do|až|から)\s*$/iu;

const PAY_WORD =
  /(?<![A-Za-z])(?:salary|salaries|salaried|pay|paid|compensation|comp|wages?|remuneration|base|rate|earn|earnings|income|range|package|ctc|lpa|gehalt|gehälter|jahresgehalt|bruttojahresgehalt|monatsgehalt|vergütung|verguetung|lohn|stundenlohn|entgelt|brutto|salaire|rémunération|sueldo|salario|salarial|remuneración|retribución|retribuzione|stipendio|ral|salaris|loon|lön|lønn|løn|palkka|wynagrodzenie|mzda|plat|salário|remuneração|fizetés|bérezés)(?![A-Za-z])|年収|月給|給与|給料|時給|年俸|연봉|월급|급여|시급|薪/iu;

// A bonus, a perk or the company's money, just before an amount: not pay.
const NOT_PAY_BEFORE =
  /(?:bonus|variable|\bstipends?\b|allowance|budget|reimburs|signing|sign-on|relocation|referral|funding|raised|revenue|\barr\b|\bmrr\b|valuation|\bote\b|on[- ]target|commission|\btips?\b|equity|stock|\brsus?\b|grant|invest|prize|award|per diem|insurance|tuition|learning|wellness|\bgym\b|401|pension|prämie|zuschuss|provision|\bprimes?\b|bono|comisión|propina|premio|presupuesto|weihnachtsgeld|urlaubsgeld|quota|spend)[^.;\n]{0,24}$/iu;
// The same words straight after an amount ("$2,000 learning budget", "$5k in funding").
const NOT_PAY_AFTER =
  /^\s*(?:in\s+|of\s+|per\s+(?:year|month)\s+(?:for|in)\s+|a\s+year\s+(?:for|in)\s+|annual\s+)?(?:bonus|stipends?\b|allowance|budget|signing|sign-on|relocation|referral|funding|raised|revenue|arr\b|mrr\b|valuation|ote\b|commission|equity|stock|rsus?\b|grant|investment|prize|award|per diem|credit|learning|wellness|home office|to\s+spend|towards?|for\s+(?:learning|equipment|home|your|professional|conferences|books|education|wellness|travel|relocation|training|courses))/iu;
// A bound, not a range: "up to", "from", "at least", "average".
const BOUND_BEFORE =
  /(?:up\s+to|bis\s+zu|jusqu|hasta|fino\s+a|até|maximum|\bmax\.?|from|starting|start(?:s|ing)?\s+at|beginning|\bab\b|à\s+partir|a\s+partir|desde|minimum|\bmin\.?|mindest|at\s+least|\bover\b|more\s+than|above|exceed|plus\s+de|mehr\s+als|über|mínimo|minimo|\bca\.|circa|approx|around|about|~|≈|average|\bavg|median|typical|durchschnitt|moyenne|promedio|\bmedia\b)[^.;\n\d]{0,48}$/iu;

const PERIOD_WORDS: [RegExp, PayPeriod][] = [
  [
    /per\s+hour|an\s+hour|\/\s?(?:hour|hr|h|std|stunde|heure|hora|ora|uur|tim|timme)\b|hourly|(?<![A-Za-z])ph(?![A-Za-z])|p\/h|pro\s+stunde|stundenlohn|par\s+heure|de\s+l'heure|por\s+hora|all'ora|l'ora|per\s+uur|uurloon|per\s+timme|timlön|timeløn|za\s+godzinę|za\s+hodinu|時給|시급/giu,
    "hour",
  ],
  [
    /per\s+day|a\s+day|\/\s?(?:day|tag|jour|día|dia|giorno|dag)\b|daily\s+rate|day\s+rate|tagessatz|pro\s+tag|par\s+jour|(?<![A-Za-z])tjm(?![A-Za-z])|por\s+día|al\s+día|al\s+giorno|per\s+dag|dagtarief|日給|일급/giu,
    "day",
  ],
  [
    /per\s+week|a\s+week|\/\s?(?:week|wk)\b|weekly|wöchentlich|par\s+semaine|por\s+semana|semanal/giu,
    "week",
  ],
  [
    /per\s+month|a\s+month|each\s+month|\/\s?(?:month|mo|mth|monat|mois|mes|mês|mese|maand|mån|mnd|mies|měs)(?![A-Za-zåäöéêíěčřšžý])|monthly|monatlich|pro\s+monat|im\s+monat|monatsgehalt|mensuel(?:le)?|par\s+mois|mensual(?:es)?|por\s+mes|al\s+mes\b|mensil[ei]|al\s+mese|per\s+maand|maandelijks|i\s+månaden|per\s+måned|månadslön|månedsløn|miesięcznie|mies\.|měsíčně|měsíční|月給|月収|월급|por\s+mês|mensais|mensal/giu,
    "month",
  ],
  [
    /per\s+(?:year|annum)|a\s+year|each\s+year|\/\s?(?:year|yr|y|annum|an|jahr|año|ano|anno|jaar|år)(?![A-Za-zåäöéêíñ])|annual(?:ly)?|yearly|(?<![A-Za-z])p\.?\s?a\.?(?![A-Za-z])|pro\s+jahr|im\s+jahr|jährlich|jahresgehalt|par\s+an\b|annuel(?:le)?|par\s+année|por\s+año|al\s+año|anual(?:es)?|all'anno|annu[oa]\b|(?<![A-Za-z])ral(?![A-Za-z])|per\s+jaar|jaarsalaris|om\s+året|per\s+år|årslön|årsløn|rocznie|ročně|年収|年俸|연봉|(?<![A-Za-z])(?:lpa|ctc)(?![A-Za-z])|por\s+ano|ao\s+ano/giu,
    "year",
  ],
];
// A period word counts for an amount within this many characters of it.
const PERIOD_NEAR = 60;

const SYMBOL_CODE: Record<string, string> = {
  US$: "USD",
  CA$: "CAD",
  C$: "CAD",
  AU$: "AUD",
  A$: "AUD",
  NZ$: "NZD",
  S$: "SGD",
  HK$: "HKD",
  MX$: "MXN",
  R$: "BRL",
  NT$: "TWD",
  "€": "EUR",
  "£": "GBP",
  "₹": "INR",
  "₩": "KRW",
  원: "KRW",
  "₪": "ILS",
  "₺": "TRY",
  "₱": "PHP",
  "₦": "NGN",
  "₫": "VND",
  "₴": "UAH",
  "฿": "THB",
  円: "JPY",
  元: "CNY",
  RMB: "CNY",
  NIS: "ILS",
  Rs: "INR",
  Rp: "IDR",
  RM: "MYR",
  zł: "PLN",
  Kč: "CZK",
  Ft: "HUF",
  lei: "RON",
};
const DOLLAR_CODES = new Set(["USD", "CAD", "AUD", "NZD", "SGD", "HKD", "MXN", "TWD"]);
// "$", "¥" and "kr" name a currency only with the line or the job's country.
type Sign = string | "$" | "¥" | "kr";

function signOf(token: string | undefined): Sign | null {
  if (!token) return null;
  const bare = token.replace(/\.$/, "");
  if (bare === "$" || bare === "¥" || bare === "kr") return bare;
  if (/^euros?$/i.test(bare)) return "EUR";
  if (isPayCurrency(bare)) return bare;
  return SYMBOL_CODE[bare] ?? null;
}

// One amount's sign from before and after it: "$150,000 CAD" is Canadian; "€50 $" names two and is nothing.
function joinSigns(a: Sign | null, b: Sign | null): Sign | null | false {
  if (!a || !b || a === b) return a ?? b;
  if (a === "$" && DOLLAR_CODES.has(b)) return b;
  if (b === "$" && DOLLAR_CODES.has(a)) return a;
  if (a === "¥" && (b === "JPY" || b === "CNY")) return b;
  if (b === "¥" && (a === "JPY" || a === "CNY")) return a;
  if (a === "kr" && /^(?:SEK|NOK|DKK|ISK)$/.test(b)) return b;
  if (b === "kr" && /^(?:SEK|NOK|DKK|ISK)$/.test(a)) return a;
  return false;
}

const LOCAL_DOLLAR: Record<string, string> = {
  CA: "CAD",
  AU: "AUD",
  NZ: "NZD",
  SG: "SGD",
  HK: "HKD",
  TW: "TWD",
};
// "$" here may be pesos.
const PESO_PLACES = new Set(["MX", "AR", "CL", "CO", "UY", "DO", "CU", "PH"]);
const KRONA: Record<string, string> = { SE: "SEK", NO: "NOK", DK: "DKK", IS: "ISK" };

// A sign the line or places settle: the one code of its kind the line names, else the job's country.
function settle(sign: Sign, line: string, countries: readonly string[]): string | null {
  if (sign !== "$" && sign !== "¥" && sign !== "kr") return sign;
  const named = new Set<string>();
  for (const match of line.matchAll(/(?<![A-Za-z])([A-Z]{3})(?![A-Za-z])|円|元/gu)) {
    const code = match[1] ?? (match[0] === "円" ? "JPY" : "CNY");
    if (isPayCurrency(code)) named.add(code);
  }
  const pick = (allowed: (code: string) => boolean, local: Record<string, string>) => {
    const fromLine = [...named].filter(allowed);
    if (fromLine.length === 1) return fromLine[0]!;
    if (fromLine.length > 1) return null;
    const fromPlaces = new Set(countries.flatMap((country) => local[country] ?? []));
    return fromPlaces.size === 1 ? [...fromPlaces][0]! : null;
  };
  if (sign === "¥")
    return pick((code) => code === "JPY" || code === "CNY", { JP: "JPY", CN: "CNY" });
  if (sign === "kr") return pick((code) => /^(?:SEK|NOK|DKK|ISK)$/.test(code), KRONA);
  const fromLine = [...named].filter((code) => DOLLAR_CODES.has(code));
  if (fromLine.length === 1) return fromLine[0]!;
  if (fromLine.length > 1) return null;
  if (countries.includes("US")) return "USD";
  if (countries.some((country) => PESO_PLACES.has(country))) return null;
  const local = new Set(countries.flatMap((country) => LOCAL_DOLLAR[country] ?? []));
  if (local.size > 1) return null;
  return local.size === 1 ? [...local][0]! : "USD";
}

type Token = {
  start: number;
  end: number;
  value: number;
  mult: string | null;
  sign: Sign | null;
  plus: boolean;
};

function numberOf(text: string): number {
  // Grouped thousands ("120,000", "120.000", "120 000", "120'000"), maybe with cents.
  const grouped = /^(\d{1,3}(?:[,.'’\u00a0\u202f\u2009 ]\d{3})+)(?:[.,](\d{1,2}))?$/u.exec(text);
  if (grouped) return Number(`${grouped[1]!.replace(/\D/g, "")}.${grouped[2] ?? "0"}`);
  return Number(text.replace(",", "."));
}

const MULTIPLIERS: Record<string, number> = { k: 1e3, tsd: 1e3, thousand: 1e3, 万: 1e4, 만: 1e4 };
const LAKH = /^(?:lakhs?|lacs?|lpa|l)$/;

function multOf(mult: string | null): number {
  if (!mult) return 1;
  const key = mult.toLowerCase().replace(/\.$/, "");
  return LAKH.test(key) ? 1e5 : (MULTIPLIERS[key] ?? 1);
}

function tokensOf(line: string): Token[] {
  const out: Token[] = [];
  for (const match of line.matchAll(AMOUNT)) {
    const groups = match.groups!;
    const pre = signOf(groups.pre);
    const post = signOf(groups.post);
    const sign = joinSigns(pre, post);
    if (sign === false) continue;
    // "R" alone, "RM" before an unrelated word and the like: a currency group that names nothing is no currency.
    if ((groups.pre && !pre) || (groups.post && !post)) continue;
    const end = match.index + match[0].length;
    out.push({
      start: match.index,
      end,
      value: numberOf(groups.num!),
      mult: groups.mult ?? null,
      sign,
      plus: line[end] === "+",
    });
  }
  return out;
}

function periodNear(line: string, start: number, end: number): PayPeriod | null {
  let best: { period: PayPeriod; distance: number } | null = null;
  for (const [pattern, period] of PERIOD_WORDS) {
    for (const match of line.matchAll(pattern)) {
      const at = match.index;
      const distance =
        at >= end ? at - end : at + match[0].length <= start ? start - at - match[0].length : 0;
      if (distance > PERIOD_NEAR) continue;
      // After the amount wins a tie ("$50 per hour").
      const score = at >= end ? distance : distance + 0.5;
      if (!best || score < best.distance) best = { period, distance: score };
    }
  }
  if (!best && /LPA|lakhs?\s+per\s+annum/i.test(line)) return "year";
  return best?.period ?? null;
}

type Found = { min: number; max: number; currency: string; period: PayPeriod };

// Amounts as a range in one currency and period, checked; null for anything unsure.
function rangeOf(
  a: Token,
  b: Token,
  line: string,
  countries: readonly string[],
  lineSign: string | null,
): Found | null {
  let multA = a.mult;
  let multB = b.mult;
  // "€50-60k", "600～900万円": the second amount's multiplier covers the first.
  if (multB && !multA && a.value < 1000) multA = multB;
  if (multA && !multB && b.value < 1000) multB = multA;
  const joined = joinSigns(a.sign, b.sign);
  if (joined === false) return null;
  const lakh = [multA, multB].some((mult) => mult && LAKH.test(mult.toLowerCase()));
  const tenThousands = [multA, multB].some((mult) => mult === "万" || mult === "만");
  let sign: Sign | null = joined ?? lineSign;
  if (!sign && lakh) sign = "INR";
  if (!sign) return null;
  const currency = settle(sign, line, countries);
  if (!currency) return null;
  if (lakh && currency !== "INR") return null;
  if (tenThousands && !/^(?:JPY|CNY|KRW)$/.test(currency)) return null;
  const min = a.value * multOf(multA);
  const max = b.value * multOf(multB);
  let period = periodNear(line, a.start, b.end) ?? (lakh ? "year" : null);
  if (!period) {
    // No period named: yearly only when it can't be a month's or an hour's pay.
    const rate = PER_USD[currency];
    if (!rate || min / rate < BARE_YEAR_FLOOR_USD) return null;
    period = "year";
  }
  return checkedPay({ min, max, currency, period });
}

const hasPayWord = (line: string) => PAY_WORD.test(line);

// The single currency a line names, for a range written without one ("Gehalt (EUR): 50.000 - 60.000").
function lineSignOf(line: string, tokens: readonly Token[]): string | null {
  const signs = new Set(tokens.flatMap((token) => (token.sign ? [token.sign] : [])));
  for (const match of line.matchAll(new RegExp(CODES, "gu"))) {
    const sign = signOf(match[0]);
    if (sign) signs.add(sign);
  }
  return signs.size === 1 ? [...signs][0]! : null;
}

// The pay range a post's text states, or null. `places` is the job's places (job-places.ts: country codes, groups),
// which settle what "$", "¥" and "kr" mean.
export function payFromText(text: string, places = ""): Pay | null {
  if (!text) return null;
  const countries = places.split(" ").filter((token) => /^[A-Z]{2}$/.test(token));
  const ranges: Found[] = [];
  const singles: Found[] = [];
  let previousPay = false;
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const payLine = hasPayWord(line);
    if (/\d/.test(line) && line.length <= 2_000) {
      const tokens = tokensOf(line);
      const lineSign = payLine ? lineSignOf(line, tokens) : null;
      const used = new Set<Token>();
      const rangesBefore = ranges.length;
      for (let t = 0; t + 1 < tokens.length; t++) {
        const a = tokens[t]!;
        const b = tokens[t + 1]!;
        if (!SEPARATOR.test(line.slice(a.end, b.start))) continue;
        used.add(a).add(b);
        t++;
        if (!payLine && !previousPay && !periodNear(line, a.start, b.end)) continue;
        if (!a.sign && !b.sign && !lineSign && !a.mult && !b.mult) continue;
        if (NOT_PAY_BEFORE.test(line.slice(Math.max(0, a.start - 40), a.start))) continue;
        if (NOT_PAY_AFTER.test(line.slice(b.end, b.end + 40)) || b.plus) continue;
        const found = rangeOf(a, b, line, countries, lineSign);
        if (found) ranges.push(found);
      }
      if (ranges.length === 0 && payLine)
        for (const token of tokens) {
          if (used.has(token) || !token.sign || token.plus) continue;
          const before = line.slice(Math.max(0, token.start - 60), token.start);
          if (NOT_PAY_BEFORE.test(before) || BOUND_BEFORE.test(before)) continue;
          if (NOT_PAY_AFTER.test(line.slice(token.end, token.end + 40))) continue;
          const found = rangeOf(token, token, line, countries, null);
          if (found) singles.push(found);
        }
      // A list of pay zones keeps its heading's context from line to line.
      if (ranges.length > rangesBefore) {
        previousPay = true;
        continue;
      }
    }
    previousPay = payLine;
  }
  return pickPay(ranges) ?? pickSingle(singles);
}

// Several ranges (pay zones, levels): those in the first one's currency and period, as one range if it stays checked.
function pickPay(found: readonly Found[]): Pay | null {
  const [first] = found;
  if (!first) return null;
  const same = found.filter(
    (pay) => pay.currency === first.currency && pay.period === first.period,
  );
  return checkedPay({
    ...first,
    min: Math.min(...same.map((pay) => pay.min)),
    max: Math.max(...same.map((pay) => pay.max)),
  });
}

// One stated amount, only when every single amount the post states agrees.
function pickSingle(found: readonly Found[]): Pay | null {
  const [first] = found;
  if (!first) return null;
  const agree = found.every(
    (pay) =>
      pay.currency === first.currency && pay.period === first.period && pay.min === first.min,
  );
  return agree ? first : null;
}
