import { useFormat, useMessages } from "@/i18n/client";
import s from "../board.module.css";
import { interviewWhen } from "./when";

export function InterviewTicket({ at, now }: { at: number; now: number }) {
  const when = interviewWhen(at, now, useMessages("applications"), useFormat());
  return (
    <div className={s.ticket} data-past={when.past || undefined}>
      <span aria-hidden className={s.day}>
        <span>{when.month}</span>
        <b>{when.day}</b>
      </span>
      <p>
        <strong>{when.lead}</strong>
        {when.detail}
        <span className="sr-only">, {when.spoken}</span>
      </p>
    </div>
  );
}
