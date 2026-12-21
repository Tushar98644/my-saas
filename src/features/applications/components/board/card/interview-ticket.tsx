import { useFormat, useMessages } from "@/i18n/client";
import { interviewWhen } from "./when";

export function InterviewTicket({ at, now }: { at: number; now: number }) {
  const when = interviewWhen(at, now, useMessages("applications"), useFormat());
  return (
    <div
      className="group flex items-center gap-2.25 rounded-[9px] bg-(--paint-iris-soft) py-1.5 pr-2.5 pl-1.5 data-past:bg-[#f3f3f6]"
      data-past={when.past || undefined}
    >
      <span
        aria-hidden
        className="grid w-8.5 flex-none overflow-hidden rounded-[7px] bg-white text-center"
      >
        <span className="bg-(--paint-iris) text-[11px]/3.5 font-semibold text-white group-data-past:bg-[#d5d6de] group-data-past:text-(--ink-2)">
          {when.month}
        </span>
        <b className="text-[15px]/5 font-semibold text-(--ink) tabular-nums">{when.day}</b>
      </span>
      <p className="min-w-0 text-[13px]/4.25 text-(--ink-2)">
        <strong className="block text-[13.5px] font-semibold text-(--ink)">{when.lead}</strong>
        {when.detail}
        <span className="sr-only">, {when.spoken}</span>
      </p>
    </div>
  );
}
