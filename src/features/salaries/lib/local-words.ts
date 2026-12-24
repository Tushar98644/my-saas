import DATA from "@/data/salaries/local.json";
import type { Locale } from "@/i18n/config";

export const LOCAL_AMOUNT_WORDS: Partial<Record<Locale, Record<string, string>>> = DATA.amount;

export const PAGAS_WORDS = DATA.pagas;

export const CLT_WORDS = DATA.clt;

export const WEEK_42_WORDS = DATA.week42;
