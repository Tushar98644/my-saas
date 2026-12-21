import DATA from "@/data/salaries/local.json";
import type { Locale } from "@/i18n/config";

// Words for pay rules one country has alone, beside the salaryCalculator messages every language translates from
// English: Brazil's CLT divisor (pt-BR, src/features/salaries/lib/clt.ts) and Spain's 14 payments a year (es). Their templates
// take placeholders English has no use for: {hours} and {divisor} (the legal week), {hour}, {year}, {pagas}.

// Amount page sentences that replace the translated ones (src/features/salaries/lib/amount-copy.ts amountMeta).
export const LOCAL_AMOUNT_WORDS: Partial<Record<Locale, Record<string, string>>> = DATA.amount;

// Spain: a year paid in 14 (12 months and two extra payments), on the pay list and in the calculator.
export const PAGAS_WORDS = DATA.pagas;

// Brazil: the CLT's hourly pay on each legal week, on the amount pages, the hub and the calculator.
export const CLT_WORDS = DATA.clt;

// Brazil's 42-hour week guide (src/lean/pages/salary-week.tsx). {placeholders} are amounts the page works out.
export const WEEK_42_WORDS = DATA.week42;
