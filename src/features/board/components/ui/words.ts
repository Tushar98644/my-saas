"use client";

import { createElement, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { useLocale, useMessages } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import { formatFor } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { rich, type RichTags } from "@/i18n/rich";
import type { MessageValue, PluralForms } from "@/i18n/types";
import type { KindGroup, WorkKind } from "@/features/board/lib/kinds";
import type { BoardLevel, EmploymentType, Seniority } from "@/features/jobs/lib/types";
import type { Region } from "@/features/jobs/lib/files/regions";
import { moneyText, shortDay } from "./format";
import type { BoardJob, BoardPay, Workplace } from "../data/types";

type Values = Record<string, MessageValue>;

const bold = (chunk: string) => createElement("b", null, chunk);

export const USUAL_NEAR = 5;

const lowerFirst = (text: string) =>
  /^\p{Lu}\p{Ll}/u.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text;

// live: false while a page written earlier is taken over, when "3 h ago" can't be told yet.
function wordsFor(locale: Locale, t: Messages["board"], live = true) {
  const format = formatFor(locale);
  const n = (value: number) => format.number(value);
  // Node says "Hong Kong SAR China", browsers "Hong Kong": a page whose words differ is drawn twice.
  const full = new Intl.DisplayNames([locale], { type: "region" });
  const short = new Intl.DisplayNames([locale], { type: "region", style: "short" });
  const country = (code: string) => {
    try {
      return (code === "US" || code === "GB" ? full : short).of(code) ?? code;
    } catch {
      return code;
    }
  };
  const kind = (value: WorkKind) => t.kind[value];
  const pay = (value: BoardPay, fullYear = false): string => {
    const amount = moneyText(value);
    const { period } = value;
    const text =
      period === "month" ||
      period === "week" ||
      period === "day" ||
      period === "hour" ||
      (fullYear && period === "year")
        ? fmt(t.pay[period], { pay: amount })
        : amount;
    const least = value.from ? fmt(t.pay.from, { pay: text }) : text;
    return value.ote ? fmt(t.pay.ote, { pay: least }) : least;
  };
  const yearly = (amount: number, currency: string) =>
    pay({ min: amount, max: amount, currency, period: "year" });
  const day = (iso: string) => shortDay(format, Date.parse(iso));
  return {
    t,
    locale,
    n,
    count: (forms: PluralForms, count: number, values?: Values) =>
      format.plural(forms, count, values),
    countRich: (forms: PluralForms, count: number, tags: RichTags = {}, values: Values = {}) =>
      rich(format.plural(forms, count, values), { b: bold, ...tags }),
    rich: (text: string, values: Values = {}, tags: RichTags = {}): ReactNode =>
      rich(text, { b: bold, ...tags }, values),
    list: (items: readonly string[]) => format.list(items, { type: "unit", style: "short" }),
    country,
    pay,
    yearly,
    kind,
    kindOrGroup: (name: KindGroup | WorkKind) =>
      name in t.kindGroup ? t.kindGroup[name as KindGroup] : kind(name as WorkKind),
    // The kind inside a sentence. German keeps its nouns' capitals.
    kindInText: (value: WorkKind) => (locale === "de" ? kind(value) : lowerFirst(kind(value))),
    level: (value: Seniority) => t.level[value],
    workplace: (value: Workplace) => t.workplace[value],
    // "onsite" also holds the jobs that say nothing of where the work is done.
    workplaceChoice: (value: Workplace) =>
      value === "onsite" ? t.filters.onsite : t.workplace[value],
    levelChoice: (value: BoardLevel) =>
      value === "unstated" ? t.filters.levelUnstated : t.level[value],
    type: (value: EmploymentType) => t.type[value],
    region: (value: Region) => t.region[value],
    ago: (iso: string, now = Date.now()) => {
      if (!live) return "";
      const minutes = Math.max(1, Math.round((now - Date.parse(iso)) / 60_000));
      if (minutes < 60) return fmt(t.ago.minutes, { count: n(minutes) });
      const hours = Math.round(minutes / 60);
      if (hours < 24) return fmt(t.ago.hours, { count: n(hours) });
      const days = Math.round(hours / 24);
      if (days > 90) return day(iso);
      return days === 1 ? t.ago.yesterday : format.plural(t.ago.days, days);
    },
    history: (history: NonNullable<BoardJob["history"]>) =>
      history.posts >= 2
        ? format.plural(t.history.posted, history.posts, { day: day(history.since) })
        : fmt(t.history.open, { day: day(history.since) }),
    usual: (usual: NonNullable<BoardJob["usual"]>, level: Seniority | null) => {
      const role = locale === "de" ? usual.role : lowerFirst(usual.role);
      const jobs = level
        ? fmt(t.panel.usualLevelJobs, { level: t.panel.levelWord[level], role })
        : fmt(t.panel.usualJobs, { role });
      if (Math.abs(usual.pct) < USUAL_NEAR) return fmt(t.panel.usualNear, { jobs });
      const pct = Math.abs(usual.pct);
      return fmt(usual.pct > 0 ? t.panel.usualAbove : t.panel.usualBelow, { pct, jobs });
    },
  };
}

export type BoardWords = ReturnType<typeof wordsFor>;

const noChange = () => () => {};
const yes = () => true;
const no = () => false;

export const useBoardMap = () => useMessages("boardMap");

export function useBoardWords(): BoardWords {
  const locale = useLocale();
  const t = useMessages("board");
  const live = useSyncExternalStore(noChange, yes, no);
  return useMemo(() => wordsFor(locale, t, live), [locale, t, live]);
}
