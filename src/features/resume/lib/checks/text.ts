import type { Locale } from "@/i18n/config";
import { fmt, selectPlural } from "@/i18n/format";
import { formatFor } from "@/i18n/intl";
import type fileChecksEn from "@/data/texts/en/file-checks.json";
import type { PluralForms, Translation } from "@/i18n/types";
import { joinList } from "@/features/resume/lib/lint/i18n";
import type { CheckCopy, RecruiterCheck } from "./types";

export type FileCheckMessages = Translation<typeof fileChecksEn>;

type CheckWords = Pick<RecruiterCheck, "title" | "detail" | "fix">;

function number(value: number, locale: Locale): string {
  return locale === "en" ? String(value) : formatFor(locale).number(value);
}

export function checkText(copy: CheckCopy, t: FileCheckMessages, locale: Locale): CheckWords {
  const result = t.results[copy.key];
  const units: Partial<Record<string, PluralForms>> = t.units;
  const values: Record<string, string> = {};
  for (const [key, value] of Object.entries(copy.params ?? {})) {
    if (typeof value === "string") values[key] = value;
    else if (typeof value === "number") {
      const unit = units[key];
      const shown = number(value, locale);
      values[key] = unit ? fmt(selectPlural(locale, unit, value), { count: shown }) : shown;
    } else
      values[key] = joinList(
        value.map((section) => t.sections[section]),
        locale,
      );
  }
  const count = copy.params?.count;
  const detail =
    typeof result.detail === "string"
      ? result.detail
      : selectPlural(locale, result.detail, typeof count === "number" ? count : 0);
  return {
    title: fmt(result.title, values),
    detail: fmt(detail, values),
    fix: !copy.fix ? null : fmt(t.fixes[copy.fix], values),
  };
}

export function localizeCheck(
  check: RecruiterCheck,
  t: FileCheckMessages,
  locale: Locale,
): RecruiterCheck {
  // A check saved without its copy, or with a result since dropped, keeps its English.
  return locale === "en" || !check.copy || !t.results[check.copy.key]
    ? check
    : { ...check, ...checkText(check.copy, t, locale) };
}
