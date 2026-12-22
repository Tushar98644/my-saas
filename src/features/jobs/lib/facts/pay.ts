// A job's pay range, read once at ingest (normalize.ts): from the source's own salary fields when its API has them,
// else from the post's text by a strict reader. Precision over recall: a wrong number is worse than none, so
// anything ambiguous (no currency, an unknown period, "up to", a bonus, funding, a far too wide range) is left out.
// "From €2,600 a month" is kept as a floor, never as the pay itself.
// Amounts stay in the currency and period the post gives; nothing here converts between currencies.

export const PAY_PERIODS = ["year", "month", "week", "day", "hour"] as const;
export type PayPeriod = (typeof PAY_PERIODS)[number];
// ote: the range is on-target earnings (base plus commission), not a salary; from: only the least it pays is stated
// (max = min). Both are shown as such, never in a median.
export type Pay = {
  min: number;
  max: number;
  currency: string;
  period: PayPeriod;
  ote?: boolean;
  from?: boolean;
};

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

const floorOf = (pay: Pay | null): Pay | null => pay && { ...pay, max: pay.min, from: true };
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

// A source's own salary fields as a checked range, or a floor when only the least is given: a currency and a period it
// names. The most alone ("up to") is nothing.
export function payFromFields(fields: {
  min?: unknown;
  max?: unknown;
  currency?: unknown;
  period?: unknown;
}): Pay | null {
  const min = amountOf(fields.min);
  const max = amountOf(fields.max) || null;
  const currency = typeof fields.currency === "string" ? fields.currency.trim().toUpperCase() : "";
  const period = periodFrom(fields.period);
  if (min === null || !period || !isPayCurrency(currency)) return null;
  return max === null
    ? floorOf(checkedPay({ min, max: min, currency, period }))
    : checkedPay({ min, max, currency, period });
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

// "USDy120000-150000" (one amount when min = max), then "f" for a floor and "o" for on-target earnings; "" for none.
// Kept with the job's cold fields (packs.ts).
export function encodePay(pay: Pay | null): string {
  if (!pay) return "";
  const head = `${pay.currency}${PERIOD_LETTER[pay.period]}${pay.min}`;
  return (
    (pay.max === pay.min ? head : `${head}-${pay.max}`) +
    (pay.from ? "f" : "") +
    (pay.ote ? "o" : "")
  );
}

export function decodePay(text: string | null | undefined): Pay | null {
  const match = /^([A-Z]{3})([ymwdh])(\d+(?:\.\d+)?)(?:-(\d+(?:\.\d+)?))?(f)?(o)?$/.exec(
    text ?? "",
  );
  if (!match || !isPayCurrency(match[1]!)) return null;
  const min = Number(match[3]);
  const pay: Pay = {
    currency: match[1]!,
    period: LETTER_PERIOD.get(match[2]!)!,
    min,
    max: match[4] === undefined ? min : Number(match[4]),
  };
  if (match[5]) pay.from = true;
  if (match[6]) pay.ote = true;
  return pay;
}

// The scan's pay code: (currency place + 1) << 3 | period place, with PAY_OTE for on-target earnings and PAY_FROM for a
// floor; 0 for none.
export const PAY_OTE = 1 << 15;
export const PAY_FROM = 1 << 14;
export function payCodeOf(pay: Pay | null): number {
  if (!pay) return 0;
  const currency = CURRENCY_INDEX.get(pay.currency);
  if (currency === undefined) return 0;
  const marks = (pay.ote ? PAY_OTE : 0) | (pay.from ? PAY_FROM : 0);
  return ((currency + 1) << 3) | PAY_PERIODS.indexOf(pay.period) | marks;
}

// The currency part of a pay code (its place + 1), without the marks.
export const currencyPart = (code: number): number => (code & (PAY_FROM - 1)) >> 3;
export const isOteCode = (code: number): boolean => (code & PAY_OTE) !== 0;
export const isFromCode = (code: number): boolean => (code & PAY_FROM) !== 0;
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

// A job's pay: the source's own fields, else the post's text. A floor from the fields gives way to a range in the text;
// null fields say the text's figure is not to be trusted either.
export function jobPay(
  fields: Pay | null | undefined,
  text: string,
  places: string,
  who?: PostedBy,
): Pay | null {
  if (fields === null || (fields && !fields.from)) return withOte(fields, text);
  const read = payFromText(text, places, who);
  return read && !(fields && read.from) ? read : withOte(fields ?? null, text);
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
// What every pay line has: a sign, a code or an Indian or East Asian multiplier. Half of all posts have none.
const MONEY = new RegExp(
  String.raw`[$€£₹¥₩₪₺₱₦₫₴฿円元원万만]|${POST_CODES}|[Ll]akh|[Ll]acs?\b|LPA|\dL\b`,
  "u",
);
// "CAD $47,544": a code and a sign together.
const CODE_AND_SIGN =
  /(?<![A-Za-z])(USD|CAD|AUD|NZD|SGD|HKD|EUR|GBP|INR)\s?(?:US|CA|C|AU|A|NZ|S|HK)?[$€£₹]\s?(?=\d)/g;
const NUM = String.raw`(?<![\d.,'’])(?<num>\d{1,3}(?:[,.'’\u00a0\u202f\u2009 ]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)(?!\d)(?![.,'’]\d)`;
const MULT = String.raw`(?:\s?(?<mult>[kK](?![A-Za-z])|[Tt]sd\.?|TSD|thousand|万|만|lakhs?|lacs?|LPA|L(?![A-Za-z])))?`;
// Never millions, billions, crores or percentages.
// "£55,000per annum", "£16.01ph": a word run on into the amount.
const NOT_AFTER = String.raw`(?!\d|(?!per|and|based|annual|depend|im\s|(?:ph|pa|pw|pcm|hr|gross|brutt?o)(?![A-Za-z]))[A-Za-z])(?!\s?(?:[Mm]illions?|M(?![A-Za-z])|mn|mln|Mio|Mrd|[Bb]n|[Bb]illions?|B(?![A-Za-z])|bln|%|[Cc]r(?![A-Za-z])|[Cc]rores?))`;
const AMOUNT = new RegExp(
  String.raw`(?:(?<pre>${DOLLARS}|${SIGNS}|${CODES})\s?)?${NUM}${MULT}(?:\s?(?<post>${DOLLARS}|${SIGNS}|${POST_CODES}|円|元|원))?${NOT_AFTER}`,
  "gu",
);

// "€3.589,- en €4.895,-", "$24.81/hr. to $25.84/hr.", "minimaal €2.736,- (FWG 35) en maximaal €3.864,-".
const SEPARATOR =
  /^\s*(?:[,.]\s?[-–]*|-(?=\s+tot\b))?\*?\s*(?:(?:gross|brutt?o|lordi)\s*)?(?:(?:(?:\/|per|an)\s*)?(?:hour|hr|ph|h|day|week|month|year|yr|annum)(?!\p{L})\.?)?\s*(?:\([^()]{1,16}\)\s*)?(?:-{1,2}|–|—|‒|−|~|～|〜|to|through|up\s+to|bis(?:\s+zu)?|à|a[il]?|até|hasta|tot|till?|and|und|et|ed?(?:\s+i)?|en|y|og|och|do|až|から)\s*(?:(?:an?|un)\s+)?(?:max(?:imum|imaal|imal|\.)?|massimo)?(?:\s+(?:of|di))?\s*\*?$/iu;

// "Minimum: $26.82 Maximum: $41.57".
const LEAST_BEFORE = /\bmin(?:imum)?\b[^.;\n\d]{0,50}$/iu;
const MOST_BETWEEN = /^[^\d\n]{0,60}\bmax(?:imum)?\b[^\d\n]{0,60}$/iu;

const PAY_WORD =
  /(?<![A-Za-z])(?:salary|salaries|salaried|pay|paid|compensation|comp|wages?|remuneration|base|rate|earn|earnings|income|range|package|ctc|lpa|verguetung|brutto|salaire|rémunération|sueldo|salario|salarial|remuneración|retribución|retribuzione|stipendio|ral|salaris|loon|lön|lønn|løn|palkka|wynagrodzenie|mzda|plat|salário|remuneração|pagamento|compenso|fizetés|bérezés)(?![A-Za-z])|eingruppierung|(?:gehalts|entgelt|lohn)(?:gruppe|spanne|band|rahmen)|(?:maand|uur|jaar|bruto|start|basis)(?:salaris|loon)|salaris(?:schaal|indicatie)|(?:gehalt|gehälter|lohn|entgelt|vergütung|verdienst)(?!\p{L})|年収|月給|給与|給料|時給|年俸|연봉|월급|급여|시급|薪/iu;

// A bonus, a perk or the company's money, just before an amount: not pay.
const NOT_PAY_BEFORE =
  /(?:bonus|variable|\bwork\s+trial|\bstipends?\b|allowance|budget(?!ed\s+(?:at|between|from|for\s+this))|reimburs|differential|signing|sign-on|sign-up|relocation|referral|funding|raised|revenue|\barr\b|\bmrr\b|valuation|\bote\b|\bon[- ]target|commission|\btips?\b|equity|stock|\brsus?\b|grant|invest|prize|award|per diem|insurance|\bcoverage\b|deductible|tuition|learning|wellness|\bgym\b|401|pension|mileage|\bpaniers?\b|\brepas\b|kosten|paychecks?|\btravel\W*$|\bprices?\b|\bfees?\b|\bworth\b|pay\s+advance|prämie|zuschuss|provision|\bprimes?\b|bono|comisión|propina|premio|presupuesto|weihnachtsgeld|urlaubsgeld|quota|spend)[^.;\n]{0,24}$/iu;
// The same words straight after an amount ("$2,000 learning budget", "$50 a day food delivery budget").
const NOT_PAY_AFTER = new RegExp(
  String.raw`^\s*(?:(?:\/|per\s|an?\s)\s*(?:hour|hr|day|week|month|year)\s+(?:(?:for|in)\s+)?)?(?:in\s+|of\s+)?(?:(?:annual|yearly|monthly|weekly|daily)\s+)?(?:` +
    String.raw`(?:(?!(?:plus|and|with|or|per|an?|brute?s?|brutto|bruto|gross|net|mensuel|annuel|rémunération|gehalt|salaris|base|hourly|annually|yearly|salary|pay|depending|based|including|excluding|excl|before|without|not|eligible|commensurate)\b)\p{L}+[\s-]+){0,3}(?:bonus|variable\b|stipends?\b|allowance|budget|reimbursement|differential|tips\b|vouchers?|\p{L}*(?:zuschuss|prämie|zulage|zuschlag|gutschein)|(?:urlaubs|weihnachts)geld|sonder(?:vergütung|zahlung))` +
    String.raw`|signing|sign-on|relocation|referral|funding|raised|revenue|arr\b|mrr\b|valuation|ote\b|commission|equity|stock|rsus?\b|grant|investment|prize|award|(?<!for\s)per diem|credit|learning|wellness|home office|life insurance|insurance|deductible|before\s+payday|to\s+spend|towards?|for\s+(?:learning|equipment|home|your|professional|conferences|books|education|wellness|travel|relocation|training|courses))`,
  "iu",
);
// "Store discount Wage: $18.50": the amount is what its own label says, whatever came before, unless a word on the
// label itself says otherwise ("Overtime pay: $30").
const LABEL =
  /(?<!\p{L})(?:(?:base|hourly|starting|annual|monthly|weekly|yearly|gross)\s+)*(?:wages?|pay|salary|compensation|gehalt|stundenlohn|vergütung|salaire|rémunération|salario|sueldo|salaris|uurloon|maandsalaris|stipendio|lön|wynagrodzenie|mzda|rate)(?:\s+(?:range|rate|scale|band))?(?:\s*\([^()\d]{0,30}\))?\s*(?::|\bis\b|\bof\b|[-–])?\s*$/iu;
const LABEL_SAYS_OTHERWISE =
  /(?:overtime|holiday|vacation|sick|bonus|average|avg\.?|median|premium|extra|additional|incentive|commission|variable|per diem|differential|severance|training|weekend|ote|travel|on[- ]call|hazard|retention|earned|advance)\s*$/iu;
const LABEL_SAYS_MOST = /(?:max\w*\.?|top|typical)\s*$/iu;
const notPay = (words: RegExp, before: string): boolean => {
  const label = LABEL.exec(before);
  if (!label) return words.test(before);
  const said = before.slice(0, label.index);
  return LABEL_SAYS_OTHERWISE.test(said) || (words === LOOSE_BEFORE && LABEL_SAYS_MOST.test(said));
};
// Words just before a single amount. A floor: "from" or "starting at" right before it, or a starting or least pay.
const FLOOR_BEFORE = new RegExp(
  [
    String.raw`(?:(?<!\p{L})(?:from|start(?:s|ing)?|beginning|a\s+partire?|desde|vanaf|od|ab(?!\s+sofort))|à\s+partir)(?!\p{L})(?:\s+(?:at|from|of|de|du|da|dès|bei|van|only|just|gross|brutt?o|einem|een|a|the|\p{L}*(?:lohn|gehalt|entgelt|loon|salaris|salary|salaries|pay|wages?|rates?)))*[^\p{L}\d]{0,8}$`,
    String.raw`\bstarting\s+(?:(?:base|hourly|annual|monthly|gross)\s+)*(?:pay|salary|salaries|wages?|rates?|compensation)\b[^.;\n\d]{0,45}$`,
    String.raw`(?:minimum|minimaa?l|\bmini(?=\W*$)|(?<!\d\s?)\bmin\b\.?|m[ií]nimo|mindest\p{L}*|\bmind\.|kollektivvertrag\p{L}*)(?:(?!requirement|qualif|experien|educat|degree|\bage\b|years?\b)[^.;\n\d]){0,60}$`,
    String.raw`(?:\bat\s+least|\bnot\s+less\s+than|\bnon\s+inferiore|\bsup[ée]rieure?\s+à|\bno\s+inferior|\bnicht\s+unter|\bniet\s+lager)(?!\p{L})[^.;\n\d]{0,12}$|[>≥]\s*$`,
  ].join("|"),
  "iu",
);
// What the pay grows to later is neither the pay nor its floor.
const LATER =
  /(?:\bincreas(?:e|es|ed|ing)|\bris(?:e|es|ing)|\bgoes?\s+up|\bgoing\s+up|\bonce\s+(?:you|qualified|trained)|\bafter\s+(?:you|\d|the|your|an?|completi|passing|training|probation|successful)|\bupon\s+(?:completi|passing|qualif)|\bwhen\s+(?:you|qualified)|\bfollowing\s+(?:completi|probation)|\bnach\s+(?:\p{L}+\s+){0,2}(?:probezeit|einarbeitung|ausbildung|abschluss|\d+\s+(?:monat|jahr)))[^.;\n]{0,90}$/iu;
// The start of a range that wasn't read as one is a floor, its end is nothing.
const RANGE_STARTS =
  /\b(?:between|zwischen|entre|tussen|mellan|mellem)\b[^.;\n\d]{0,30}$|\brange of\W{0,3}$/iu;
const RANGE_ENDS = /\b(?:between|zwischen|entre|tussen|mellan|mellem)\b[^.;•|)\n]*\d[^.;•|)\n]*$/iu;
// "(€3.350 - …)", "$30.00 per hour and up", "$20/hr+ based on experience": only the start is told.
const OPEN_AFTER =
  /^\s*(?:(?:-|–|—)\s*(?:…|\.{2,}|\?)|(?:(?:\/|per|an)?\s*(?:hour|hr|year|yr|annum)\.?)?\s*(?:hourly\s+)?(?:and\s+(?:up\b|above|higher)|or\s+(?:more|higher|above)|up\s+to\s+[$£€]?\d|\+\s*(?:based|depending|doe\b|$|[,.;|(])))/iu;
// Neither the pay nor its floor: a top, a guess, an average, or pay for some hours only.
const LOOSE_BEFORE =
  /(?:up\s+to|as\s+(?:much|high)\s+as|\breach|\btop\s+(?:performer|earner|seller)|\bmeilleurs?\b|\batteign|during\s+(?:\p{L}+\s+)?training|\btraining\s+(?:pay|rate|wage)|upp\s+till|op\s+til|\btot\b|bis\s+zu|jusqu|hasta|fino\s+a|até|maxim\p{L}*|maksym\p{L}*|\bm[aá]x\b\.?|\bover\b|more\s+than|above|exceed|plus\s+de|mehr\s+als|(?<!\p{L})über(?!\p{L})|\bca\.|circa|\benviron(?!n)|approx|around|about|~|≈|average|\bavg|median|typical|durchschnitt|moyenne|promedio|\bmedia\b|overtime|holiday|differential|premium|extra|additional|zulage|zuschlag|zuschläge|gesondert|sonderzahlung|bonus|budget|discount|rabatt|gutschein|sachbezug|kinder|fahrt|ticket)[^.;\n\d]{0,60}$/iu;
// A range of what people earn on average, or with their tips, is not what the job pays.
const AVERAGE_BEFORE =
  /\b(?:average|avg|median|potential|typically\s+(?:earn|make)|equivalent\s+(?:of|to)|moyenne|promedio|durchschnitt\p{L}*)\b(?:[^.;\n\d]|\bW-?2\b){0,70}$/iu;
const AVERAGE_AFTER =
  /^[^.;\n]{0,25}?(?:\bon\s+average|\baverage\b(?!\s+of)|\bavg\b|\b(?:with|including|incl\.?|w\/)\s+tips|\b(?:during|while|for|in)\s+(?:\p{L}+\s+)?training\b|\btraining\s+(?:pay|rate|wage)|\bcombined\s+with|\b(?:inkl|einschl)\p{L}*\.?\s+\p{L}*zuschl)/iu;
// "Pay rate: $18+"
const PLUS_AFTER = /(?:salary|pay|pay\s+rate|wage|rate)\s*(?:is|:|-|–|of)?\s*$/iu;
// What the best sellers may earn is no floor.
const HYPE =
  /top\s+(?:performers?|earners?|\d+\s?%)|potential|performers|\bon[- ]target|\bOTE\b|first[- ]year|uncapped|commission|average|total\s+compensation|opportunity\s+to\s+(?:earn|make)/iu;
// Pay for a piece of work, not for time; "per 4 weken" is no month.
const PER_PIECE =
  /(?<!not\s)flat\s+(?:rate|fee)|\beach\b(?!\s+(?:hour|day|week|month|year))|per\s+(?:completed\s+)?(?:store|class|visit|session|shift|project|event|unit|case|patient|night|mile|article|job|draw|location|delivery|drop|stop|trip|load|route|call|lead|sale|hour\s+of)/iu;
const OTHER_UNIT =
  /^[^\p{L}\d]{0,4}(?:(?:gross|brutt?o|base\s+rate)\s+)?(?:(?:per|every|each|alle|pro)\s+(?:\d|two\b|four\b|other\b|twee\b|vier\b|zwei\b|fortnight|pay\s?period)|per\s+(?!hour|hr|h\b|std|stunde|heure|hora|ora\b|uur|tim|day|diem|dag|tag|jour|d[ií]a|giorno|week|wk|woche|semaine|semana|settimana|vecka|uke|month|mo\b|mth|monat|maand|mois|mes|mês|mån|måned|mnd|year|yr|y\b|annum|anno|an\b|année|jaar|jahr|año|ano|år|calendar|fte)\p{L}|\/\s*(?:visit|class|session|shift|appointment|unit|deliver|contracted|credit|project|event|patient|mile|night|stop|load|draw|piece)|bi-?weekly|fortnightly|semi-?monthly)/iu;
// "Pay Per Visit/Unit Rate $33.00".
const PIECE_BEFORE =
  /per[- ](?:visit|unit|class|session|shift|project|event|patient|mile|article|job|delivery|load|call|inspection)\b[^.;\n\d]{0,30}$/iu;
// A range that counts commission: on-target earnings.
const TARGET_BEFORE =
  /(?:\bote\b|\bon[- ]target\s+(?:earnings?|compensation|comp|pay|income)|(?:including|inclusive\s+of|with)\s+(?:\p{L}+\s+)?(?:commissions?|bonus(?:es)?)(?:\s+and\/?(?:or)?\s+(?:commissions?|bonus(?:es)?))?)(?:(?!\bbase\s+(?:of|salary|pay)\b)[^.;\n\d]){0,30}$/iu;
const TARGET_AFTER =
  /^\s*(?:(?:in|USD|EUR|GBP|CAD|gross|per\s+year|\/\s?(?:yr|year)|annual(?:ly)?)\s+)*\(?(?:OTE\b|on[- ]target)/iu;
// "1. Ausbildungsjahr: 1.200 €": an apprentice's month, by year of training.
const TRAINING_YEAR =
  /(?:\d\.|erste[ns]?|zweite[ns]?|dritte[ns]?|vierte[ns]?)\s*(?:ausbildungs|lehr|praxis|bildungs)?jahr/iu;
const TRAINING_PAY = { min: 550, max: 2_600 };
// Amounts of the law, not this job's pay: the most a German Minijob pays a month, year by year, and the US minimum wage.
const LEGAL_AMOUNTS = new Set("EURm450 EURm520 EURm538 EURm556 EURm603 USDh7.25".split(" "));

const PERIOD_WORDS: [RegExp, PayPeriod][] = [
  [
    /per\s+(?:hour|hr)\b|(?<=[$£€]\s?[\d.,]{1,7}\s?)hr\b|an\s+(?:hour|hr)\b|each\s+hour|\/\s?(?:hour|hr|h|std|stunde|heure|hora|ora|uur|tim|timme)\b|hourly|(?<![A-Za-z])ph(?![A-Za-z])|p\/h|(?:pro|je|die)\s+stunde|stunden(?:lohn|satz|vergütung)|par\s+heure|de\s+l['’]heure|por\s+hora|all'ora|l'ora|per\s+uur|uurloon|per\s+timme|timlön|timeløn|za\s+godzinę|za\s+hodinu|時給|시급/giu,
    "hour",
  ],
  [
    /per\s+day|a\s+day|\/\s?(?:day|tag|jour|día|dia|giorno|dag)\b|daily\s+rate|day\s+rate|tagessatz|pro\s+tag|par\s+jour|(?<![A-Za-z])tjm(?![A-Za-z])|por\s+día|al\s+día|al\s+giorno|per\s+dag|dagtarief|日給|일급/giu,
    "day",
  ],
  [
    /(?<!(?:hours?|hrs?|days?|uur|uren|stunden)\s+)(?:per|a)\s+week|\/\s?(?:week|wk)\b|(?<!bi[- ]?)weekly|wöchentlich|par\s+semaine|por\s+semana|semanal/giu,
    "week",
  ],
  [
    /per\s+month|a\s+month|each\s+month|\/\s?(?:month|mo|mth|monat|mois|mes|mês|mese|maand|mån|mnd|mies|měs)(?![A-Za-zåäöéêíěčřšžý])|(?<!(?:bi|semi)[- ]?)monthly|monatlich|pro\s+monat|im\s+monat|monats(?:gehalt|brutto|lohn|entgelt|vergütung|verdienst|einkommen)|maand(?:salaris|loon)|\bmtl\b|mensuel(?:le)?|par\s+mois|mensual(?:es)?|por\s+mes|al\s+mes\b|mensil[ei]|al\s+mese|per\s+maand|maandelijks|i\s+månaden|per\s+måned|månadslön|månedsløn|miesięcznie|mies\.|měsíčně|měsíční|月給|月収|월급|por\s+mês|mensais|mensal/giu,
    "month",
  ],
  [
    /per\s+(?:year|annum)|a\s+year|each\s+year|\/\s?(?:year|yr|y|annum|an|jahr|año|ano|anno|jaar|år)(?![A-Za-zåäöéêíñ])|(?<!semi[- ]?)annual(?:ly)?|yearly|(?<![A-Za-z])p\.?\s?a\.?(?![A-Za-z])|pro\s+jahr|im\s+jahr|jährlich|jahres(?:gehalt|brutto|lohn|entgelt|vergütung|verdienst|einkommen|zielgehalt)|par\s+an\b|annuel(?:le)?|par\s+année|por\s+año|al\s+año|anual(?:es)?|all'anno|annu[oa]\b|(?<![A-Za-z])ral(?![A-Za-z])|per\s+jaar|jaarsalaris|om\s+året|per\s+år|årslön|årsløn|rocznie|ročně|年収|年俸|연봉|(?<![A-Za-z])(?:lpa|ctc)(?![A-Za-z])|por\s+ano|ao\s+ano/giu,
    "year",
  ],
];
// A period word counts for an amount within this many characters of it.
const PERIOD_NEAR = 60;
// "7 weken vakantie per jaar", "30 Tage Urlaub im Jahr", "14 pagas al año": the period of something else.
const OTHER_THING_BEFORE =
  /(?:vakantie|verlof|urlaub|holidays?|vacation|\bpto|leave|days?(?:\s+off)?|dagen|tage|jours|d[ií]as|giorni|dagar|weeks?|weken|wochen|semaines|hours|hrs|uren|stunden|heures|horas|timmar|congés|vacaciones|ferie|pagas|gehälter|times|reviews?|bonus(?:es)?)\s*$/iu;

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

// A Canadian post whose place we can't read ("Valleyfield"), or that reads as California too ("Regina, SK, CA").
const SAYS_CANADA =
  /\b(?:Canad(?:a|ian|iens?|iennes?)|Ontario|Qu[ée]bec|Alberta|British Columbia|Manitoba|Saskatchewan|Nova Scotia|New Brunswick|RRSP|REER|Salaire|de l['’]heure)\b/i;
const SAYS_US = /\bUnited States\b|\bU\.?S\.?A?\b|\b401\s?\(?k\)?|\bAmerican?\b|\bFLSA\b/;
// "Surrey, BC, CA", "Neuville Qc".
const IN_CANADA =
  /(?:,\s*(?:AB|BC|MB|NB|NS|ON|SK)(?:,\s*(?:CA|CAN|Canada))?|\bQ[Cc](?:,\s*(?:CA|CAN|Canada))?)\s*$/;

// Who posted the job and where, in the post's own words: settles a "$" the place's country doesn't.
export type PostedBy = { company: string; location: string };

// The countries whose dollar "$" may be.
function dollarPlaces(
  countries: readonly string[],
  text: string,
  who: PostedBy | undefined,
): readonly string[] {
  if (who && IN_CANADA.test(who.location)) return ["CA"];
  if (who && !countries.includes("US") && /\bCanada\b/i.test(who.company)) return ["CA"];
  const unsure = countries.length === 0 || (countries.includes("US") && countries.includes("CA"));
  return unsure && SAYS_CANADA.test(text) && !SAYS_US.test(text) ? ["CA"] : countries;
}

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
      plus: /^(?:\+|\s\+\s*(?:depending|based|doe)\b)/i.test(line.slice(end, end + 14)),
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
      if (distance > PERIOD_NEAR || OTHER_THING_BEFORE.test(tail(line, at, 24))) continue;
      // After the amount wins a tie ("$50 per hour").
      const [from, to] = at >= end ? [end, at] : [at + match[0].length, start];
      // "Monthly salary: EUR 4300. Annual bonus": the other sentence's word comes last.
      const score =
        distance + (at >= end ? 0 : 0.5) + (/[.;!?•|]\s/.test(line.slice(from, to)) ? 30 : 0);
      if (!best || score < best.distance) best = { period, distance: score };
    }
  }
  if (!best && /LPA|lakhs?\s+per\s+annum/i.test(line)) return "year";
  return best?.period ?? null;
}

type Found = { min: number; max: number; currency: string; period: PayPeriod };

const HOURLY = new Set(["USD", "CAD", "GBP", "AUD", "NZD"]);
const NOT_HOURLY_AFTER =
  /^[^.;\n]{0,24}(?:class|visit|session|shift|unit|piece|night|mile|article|credit|event|deliver|location|trip|thousand)/iu;
// Where a salary with no period named is a month's.
const MONTHLY = new Set(["PLN", "CZK", "HUF", "RON", "BGN", "SEK", "NOK", "DKK"]);
const MONTHLY_EURO = new Set("DE AT SK SI EE LV LT BE NL ES PT GR LU".split(" "));

const OTHER_PRICE =
  /\b(?:pric(?:e|es|ed|ing)|fees?|costs?|orders?|menu|products?|tickets?|rent|donations?|purchases?|meals?|deals?)\b[^.;\n]{0,60}$/iu;

// Less than this (in dollars) is no year's or hour's full pay where wages are high: a monthly amount, a differential.
const RICH_MONEY = new Set("USD EUR GBP CAD AUD NZD CHF SEK NOK DKK".split(" "));
const RICH = new Set(
  "US CA GB IE AU NZ CH SE NO DK FI IS DE AT NL BE LU FR IT ES JP SG".split(" "),
);
const RICH_LEAST: Partial<Record<PayPeriod, number>> = {
  year: 9_000,
  month: 250,
  week: 100,
  day: 30,
  hour: 5,
};

function tooLittle({ min, currency, period }: Found, countries: readonly string[]): boolean {
  const least = RICH_LEAST[period];
  if (!least || !RICH_MONEY.has(currency) || !countries.every((country) => RICH.has(country)))
    return false;
  // A remote helper abroad may earn $4 an hour.
  if (period === "hour" && countries.length === 0) return false;
  return min / PER_USD[currency]! < least;
}

// The period of a range that names none, from its size: a year's pay can't be a month's, and where salaries are told
// by the month or the hour a small one is that, when pay is said just before it. Null when it could be either.
function barePeriod(
  { min, max, currency }: Omit<Found, "period">,
  before: string,
  after: string,
  countries: readonly string[],
): PayPeriod | null {
  const rate = PER_USD[currency];
  if (!rate) return null;
  const [low, high] = [min / rate, max / rate];
  // "per sit", "per periode": a unit the period words don't know.
  if (/^[^\p{L}\d]*(?:bruto\s+)?per\s+\p{L}/iu.test(after)) return null;
  if (low >= BARE_YEAR_FLOOR_USD) return "year";
  if (!PAY_WORD.test(before) || OTHER_PRICE.test(before)) return null;
  const monthly =
    MONTHLY.has(currency) ||
    (currency === "EUR" && countries.some((country) => MONTHLY_EURO.has(country)));
  if (monthly) return low >= 700 && high <= 14_000 ? "month" : null;
  // From the US minimum wage up.
  return HOURLY.has(currency) && low >= 7.25 && high <= 120 && !NOT_HOURLY_AFTER.test(after)
    ? "hour"
    : null;
}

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
  // "$25/hour - $75k/year": two different pays, not a range.
  const [own] = a === b ? [] : periodsIn(line.slice(a.end, b.start));
  if (own) {
    const [other] = periodsIn(line.slice(b.end, b.end + 16));
    if ((multB && !multA) || (other && other !== own)) return null;
  }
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
  // "£27,000 - £29,000, and £0.30/hour more in Botley": no hour pays that.
  if (period === "hour" && min / (PER_USD[currency] ?? 1) >= BARE_YEAR_FLOOR_USD) period = null;
  period ??= barePeriod(
    { min, max, currency },
    joined ? tail(line, a.start, 110) : "",
    line.slice(b.end),
    countries,
  );
  if (!period || tooLittle({ min, max, currency, period }, countries)) return null;
  return checkedPay({ min, max, currency, period });
}

const periodsIn = (words: string): PayPeriod[] =>
  PERIOD_WORDS.flatMap(([pattern, period]) => (words.search(pattern) >= 0 ? [period] : []));

const hasPayWord = (line: string) => PAY_WORD.test(line);

// The single currency a line names, for a range written without one ("Gehalt (EUR): 50.000 - 60.000").
function lineSignOf(line: string, tokens: readonly Token[]): string | null {
  const signs = new Set(tokens.map((token) => token.sign));
  for (const [word] of line.matchAll(new RegExp(CODES, "gu"))) signs.add(signOf(word));
  signs.delete(null);
  return signs.size === 1 ? [...signs][0]! : null;
}

const LONG_LINE = 1_000;
const PIECE = 500;

// Others break a range over lines: "$\n70,304\n-\n$74,664".
const SIGN_ALONE = /(?<!\d[ \t]?)([$£])[ \t]*\n\s*(?=\d)/g;
const DASH_ALONE = /(?<=[$€£]\s?[\d.,]{2,12}[kK]?)[ \t]*\n\s*([-–—]|to)\s*(?=[$€£]\s?\d)/g;

// "$\n105\n,\n2\n00": a number in pieces can't be put together.
const BROKEN = /[$€£]\s*\d{1,3}[ \t]*\n\s*,/g;

// Some sources send a whole post as one line: it is cut at its sentences' ends, and a long stretch without any where no
// amount is near.
function linesOf(text: string): string[] {
  const whole = text.replace(BROKEN, " ").replace(SIGN_ALONE, "$1").replace(DASH_ALONE, " $1 ");
  return whole.split("\n").flatMap((line) =>
    line.length <= LONG_LINE
      ? [line]
      : line.split(/(?<=[^\d\s][.!?;•])\s+(?=[\p{Lu}•*])/u).flatMap((sentence) => {
          const pieces: string[] = [];
          let start = 0;
          for (let at = PIECE; at < sentence.length - PIECE; at++) {
            if (sentence[at] !== " " || /[\d$€£]/.test(sentence.slice(at - 40, at + 40))) continue;
            pieces.push(sentence.slice(start, at));
            start = at;
            at += PIECE;
          }
          return [...pieces, sentence.slice(start)];
        }),
  );
}

// "The pay range provided is not indicative of Sysco's actual pay range but is merely algorithmic".
const NOT_OUR_PAY = /not indicative of [^.\n]{0,40}actual pay/;

// The pay range a post's text states, or null. `places` is the job's places (job-places.ts: country codes, groups),
// which settle, with who posted it, what "$", "¥" and "kr" mean.
export function payFromText(text: string, places = "", who?: PostedBy): Pay | null {
  if (!text || !MONEY.test(text) || NOT_OUR_PAY.test(text)) return null;
  const countries = dollarPlaces(
    places.split(" ").filter((token) => /^[A-Z]{2}$/.test(token)),
    text,
    who,
  );
  const ranges: Found[] = [];
  const targets: Found[] = [];
  const training: Found[] = [];
  const singles: Found[] = [];
  const floors: Found[] = [];
  let previous = "";
  // A list of pay zones keeps its heading's context from line to line.
  let afterRange = false;
  // And a list of single amounts, its own.
  let headed = false;
  for (const raw of linesOf(text)) {
    const line = raw.trim().replace(CODE_AND_SIGN, "$1 ");
    if (!line) continue;
    const before = previous;
    const inList = afterRange;
    const inSingles = headed;
    previous = line;
    afterRange = false;
    headed = false;
    if (!/\d/.test(line) || !MONEY.test(line)) continue;
    const tokens = tokensOf(line);
    if (tokens.length === 0) continue;
    const payLine = hasPayWord(line);
    const lineSign = payLine ? lineSignOf(line, tokens) : null;
    const used = new Set<Token>();
    const rangesBefore = ranges.length;
    if (TRAINING_YEAR.test(line))
      for (const { sign, mult, value, start } of tokens)
        if (sign === "EUR" && !mult && value >= TRAINING_PAY.min && value <= TRAINING_PAY.max)
          if (!LOOSE_BEFORE.test(tail(line, start, 30)))
            training.push({ min: value, max: value, currency: "EUR", period: "month" });
    for (let t = 0; t + 1 < tokens.length; t++) {
      const a = tokens[t]!;
      const b = tokens[t + 1]!;
      const between = line.slice(a.end, b.start);
      if (
        !SEPARATOR.test(between) &&
        !(
          a.sign &&
          b.sign &&
          MOST_BETWEEN.test(between) &&
          LEAST_BEFORE.test(tail(line, a.start, 70))
        )
      )
        continue;
      used.add(a).add(b);
      t++;
      if (!payLine && !inList && !hasPayWord(before) && !periodNear(line, a.start, b.end)) continue;
      const after = line.slice(b.end, b.end + 60);
      // Beside an amount with its own sign, a small "10 - 12" is hours and "1700 - 2300" a shift.
      const bare = !a.sign && !b.sign && !a.mult && !b.mult;
      if (bare && (!lineSign || (a.value < 10_000 && tokens.some((token) => token.sign)))) continue;
      const told = TARGET_AFTER.test(after);
      const target =
        told || (TARGET_BEFORE.test(tail(line, a.start, 60)) && !/^\W*base\b/i.test(after));
      if (!target && (line[b.end] === "+" || notPay(NOT_PAY_BEFORE, tail(line, a.start, 60))))
        continue;
      const near = tail(line, a.start, 90);
      if (AVERAGE_BEFORE.test(near) || PIECE_BEFORE.test(near) || AVERAGE_AFTER.test(after))
        continue;
      if ((!told && NOT_PAY_AFTER.test(after)) || OTHER_UNIT.test(after)) continue;
      const found = rangeOf(a, b, line, countries, lineSign);
      if (found) (target ? targets : ranges).push(found);
    }
    if (ranges.length > rangesBefore) afterRange = true;
    if (ranges.length > 0 || training.length > 0) continue;
    // "Pay:", then "$130 per day" and "$150 per day (with a degree)", a line each.
    const underPay = payLine || inSingles || (before.length <= HEADING && hasPayWord(before));
    for (const token of tokens) {
      if (used.has(token) || !token.sign) continue;
      if (!underPay && !BY_THE_HOUR.test(line.slice(token.end, token.end + 30))) continue;
      // "Minimum salary:" may be a heading on the line above.
      const heading = token.start < 4 && before.length <= HEADING ? `${before} ` : "";
      const near = heading + tail(line, token.start, 70);
      const after = line.slice(token.end, token.end + 60);
      if (notPay(NOT_PAY_BEFORE, near) || notPay(LOOSE_BEFORE, near)) continue;
      if (LATER.test(tail(line, token.start, 120)) || RANGE_ENDS.test(near)) continue;
      if (AVERAGE_BEFORE.test(near) || PIECE_BEFORE.test(near)) continue;
      if (NOT_PAY_AFTER.test(after) || OTHER_UNIT.test(after) || AVERAGE_AFTER.test(after))
        continue;
      if (PER_PIECE.test(after + tail(near, 70, 30))) continue;
      const floor =
        FLOOR_BEFORE.test(near) ||
        RANGE_STARTS.test(near) ||
        OPEN_AFTER.test(after) ||
        (token.plus && PLUS_AFTER.test(near));
      if (floor ? HYPE.test(tail(line, token.start, 140) + after) : token.plus) continue;
      // Half of a range that wasn't one ("$18 - 401k"), or of a number ("$99, 782").
      if (/^\s*(?:-|–|to)\s*[$£€]?\d|^,\s\d{3}(?![\d%])/.test(after)) continue;
      const found = rangeOf(token, token, line, countries, null);
      if (!found || LEGAL_AMOUNTS.has(encodePay(found))) continue;
      (floor ? floors : singles).push(found);
      headed = !payLine;
    }
  }
  // The first year's pay alone is where an apprentice starts.
  if (training.length === 1) floors.push(...training);
  const target = pickPay(targets);
  return (
    pickPay(ranges) ??
    (training.length > 1 ? pickPay(training) : null) ??
    pickStated(singles, floors) ??
    (target && { ...target, ote: true })
  );
}

// "Hourly rate:" on the line above; "$28.22 per hour" needs no other word.
const HEADING = 40;
const BY_THE_HOUR =
  /^\s*(?:(?:gross|brutt?o|lordi|brut)\s+)?(?:(?:\/|per|an)\s*(?:hour|hr)\b|(?:pro|je|\/)\s*(?:stunde|std)\b|all['’]ora|per\s+uur|(?:de\s+l['’]|par\s+)heure)/iu;

const tail = (line: string, end: number, chars: number) =>
  line.slice(Math.max(0, end - chars), end);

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

// One stated amount, only when every single amount the post states agrees: the same one, or the same pay told by
// another period ("£13.95 per hour, £27,202 per annum").
function pickSingle(found: readonly Found[]): Pay | null {
  const [first] = found;
  if (!first) return null;
  const yearly = yearlyOf(first.min, first.period);
  const agree = found.every((pay) => {
    if (pay.currency !== first.currency) return false;
    if (pay.period === first.period) return pay.min === first.min;
    const ratio = yearlyOf(pay.min, pay.period) / yearly;
    return ratio > 0.75 && ratio < 1.33;
  });
  return agree ? first : null;
}

// Of single amounts: the exact pay, or the least when the post also states a floor.
function pickStated(singles: readonly Found[], floors: readonly Found[]): Pay | null {
  const exact = pickSingle(singles);
  const floor = pickFloor(floors);
  if (!exact || !floor) return exact ?? floor ?? pickLowest(singles);
  if (exact.currency !== floor.currency) return exact;
  const ratio = yearlyOf(exact.min, exact.period) / yearlyOf(floor.min, floor.period);
  // "Pay $17, with experience from $20": the lower one is where the pay starts, unless it is something small beside it.
  if (exact.period === floor.period) return ratio > 0.6 && ratio < 1 ? floorOf(exact) : floor;
  return floor;
}

// Two or three amounts near each other (by shift, by level): the job pays at least the lowest.
function pickLowest(singles: readonly Found[]): Pay | null {
  const amounts = singles.map((pay) => pay.min);
  return amounts.length > 1 && Math.max(...amounts) <= 1.6 * Math.min(...amounts)
    ? pickFloor(singles)
    : null;
}

// The lowest of the floors a post states.
function pickFloor(found: readonly Found[]): Pay | null {
  if (found.length === 0 || !alike(found)) return null;
  return floorOf(found.reduce((low, pay) => (pay.min < low.min ? pay : low)));
}

const alike = ([first, ...others]: readonly Found[]) =>
  others.every((pay) => pay.currency === first!.currency && pay.period === first!.period);
