import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import { DAY_MS, dayOffset } from "@/lib/time";
import type { ApplicationsMessages } from "@/features/dashboard/components/i18n";
import { cardColumn, daysInStage, isOverdue, needsAction, type BoardCard } from "../board";

export function span(days: number, { when }: ApplicationsMessages, format: Format): string {
  if (days < 14) return format.plural(when.days, days);
  if (days < 60) return format.plural(when.weeks, Math.floor(days / 7));
  return format.plural(when.months, Math.floor(days / 30));
}

const MONTH = { month: "short" } as const;
const WEEKDAY = { weekday: "long" } as const;
const FULL = { month: "long", day: "numeric", year: "numeric" } as const;

export type InterviewWhen = {
  month: string;
  day: string;
  lead: string;
  detail: string;
  spoken: string;
  past: boolean;
  soon: boolean;
};

export function interviewWhen(
  at: number,
  now: number,
  t: ApplicationsMessages,
  format: Format,
): InterviewWhen {
  const { when } = t;
  const date = new Date(at);
  const month = format.date(date, MONTH);
  const day = String(date.getDate());
  const weekday = format.date(date, WEEKDAY);
  const sameYear = now <= 0 || date.getFullYear() === new Date(now).getFullYear();
  const detail = fmt(when.interviewOn, {
    day: sameYear ? weekday : `${weekday}, ${date.getFullYear()}`,
  });
  const spoken = format.date(date, FULL);
  if (now <= 0) {
    return { month, day, lead: weekday, detail: when.interview, spoken, past: false, soon: false };
  }
  const offset = dayOffset(at, now);
  const lead =
    offset === 0
      ? when.today
      : offset === 1
        ? when.tomorrow
        : offset > 1
          ? fmt(when.in, { span: span(offset, t, format) })
          : offset === -1
            ? when.yesterday
            : fmt(when.ago, { span: span(-offset, t, format) });
  return { month, day, lead, detail, spoken, past: offset < 0, soon: offset === 0 || offset === 1 };
}

// short: "2 weeks ago", for a card that already stands under its stage's name. On the day itself it stays whole: a bare
// "Today" under Interview would read as the interview's day.
export type StageTime = { text: string; short: string; late: boolean };

// How long the card has been at its stage; nothing for closed ones, or once an interview day says it better.
export function stageTime(
  card: BoardCard,
  now: number,
  t: ApplicationsMessages,
  format: Format,
): StageTime | null {
  const { when } = t;
  if (now <= 0) return null;
  const say = (days: number, today: string, past: string) =>
    days === 0 ? today : fmt(past, { span: span(days, t, format) });
  const days = daysInStage(card, now);
  if (card.kind === "to_apply") {
    return {
      text:
        card.item.copy && !card.item.job && !card.item.postId
          ? say(days, when.tailoredToday, when.tailored)
          : say(days, when.savedToday, when.saved),
      short: say(
        days,
        card.item.copy && !card.item.job && !card.item.postId
          ? when.tailoredToday
          : when.savedToday,
        when.ago,
      ),
      late: false,
    };
  }
  const { application } = card;
  switch (cardColumn(card)) {
    case "applied": {
      const since = Math.max(0, Math.floor((now - application.appliedAt) / DAY_MS));
      return {
        text: say(since, when.appliedToday, when.applied),
        short: say(since, when.appliedToday, when.ago),
        late: isOverdue(card, now) && !needsAction(card, now),
      };
    }
    case "interview":
      return application.interviewAt === null
        ? {
            text: say(days, when.interviewingToday, when.interviewing),
            short: say(days, when.interviewingToday, when.ago),
            late: false,
          }
        : null;
    case "offer":
      return {
        text: say(days, when.offerToday, when.offer),
        short: say(days, when.offerToday, when.ago),
        late: false,
      };
    default:
      return null;
  }
}
