import type { CalendarDay, NoticeResult } from "@/features/tools/lib/notice/period";
import { dayToDate } from "@/features/tools/lib/notice/period";
import type { Locale } from "@/i18n/config";
import type { Format } from "@/i18n/intl";
import { cn } from "@/lib/utils";

const SUNDAY_FIRST: readonly Locale[] = ["en", "pt-BR"];
const CELLS = Array.from({ length: 42 }, (_, cell) => cell);
export const LAST_DAY = "shadow-[inset_0_0_0_1.5px_var(--paint)]";

const order = ({ year, month, day }: CalendarDay) => year * 10_000 + month * 100 + day;

export function NoticeMonth({
  given,
  result,
  countFirstDay,
  format,
}: {
  given: CalendarDay | null;
  result: NoticeResult | null;
  countFirstDay: boolean;
  format: Format;
}) {
  const monday = SUNDAY_FIRST.includes(format.locale) ? 0 : 1;
  const shown = result?.lastWorkday;
  const first = shown ? new Date(shown.year, shown.month - 1, 1) : null;
  const before = first ? (first.getDay() - monday + 7) % 7 : 0;
  const length = shown ? new Date(shown.year, shown.month, 0).getDate() : 0;
  const from = given ? order(given) + (countFirstDay ? 0 : 1) : 0;
  const to = result ? order(result.lastDay) : 0;
  const inNotice = (day: number) => {
    if (!shown || day < 1 || day > length) return false;
    const at = order({ ...shown, day });
    return at >= from && at <= to;
  };

  return (
    <div aria-hidden className="text-center text-[14px] text-ink tabular-nums">
      <p className="h-6 text-left text-[15px]/5 font-semibold first-letter:uppercase">
        {first ? format.date(first, { month: "long", year: "numeric" }) : null}
      </p>
      <div className="grid grid-cols-7">
        {CELLS.slice(0, 7).map((cell) => (
          <span key={cell} className="text-[13px]/7 text-muted">
            {format.date(dayToDate({ year: 2023, month: 1, day: 1 + monday + cell }), {
              weekday: "narrow",
            })}
          </span>
        ))}
        {CELLS.map((cell) => {
          const day = cell - before + 1;
          const on = inNotice(day);
          const last = result && shown && order({ ...shown, day }) === order(result.lastDay);
          return (
            <span
              key={cell}
              className={cn(
                "my-px h-8",
                on && "bg-(--soft)",
                on && (cell % 7 === 0 || !inNotice(day - 1)) && "rounded-l-full",
                on && (cell % 7 === 6 || !inNotice(day + 1)) && "rounded-r-full",
              )}
            >
              <span
                className={cn(
                  "mx-auto grid size-8 place-items-center rounded-full",
                  last && LAST_DAY,
                  day === shown?.day && "bg-(--deep) font-semibold text-white",
                )}
              >
                {day > 0 && day <= length ? day : null}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
