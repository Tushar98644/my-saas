import { Bell, BellRing, CircleSlash, Clock, FileText } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { StatusIcon } from "@/components/dashboard/applications/status-menu";
import { formatDay } from "@/components/dashboard/i18n";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { followUpState } from "@/lib/applications/follow-up";
import { applicationHref } from "@/lib/applications/thread";
import { cn } from "@/lib/utils";
import paint from "../../../my-jobs.module.css";
import { needsAction, type BoardCard } from "../board";
import s from "../board.module.css";
import { stageTime } from "./when";

// How long the card has been at its stage, and a bell when a reminder is set. The whole sentence is there on hover and
// for screen readers; the card shows only the short of it.
export function CardWhen({ card, now }: { card: BoardCard; now: number }) {
  const t = useMessages("applications");
  const format = useFormat();
  const time = stageTime(card, now, t, format);
  const application = card.kind === "application" ? card.application : null;
  const reminder =
    application &&
    application.followUpAt !== null &&
    followUpState(application, now) === "scheduled"
      ? fmt(t.card.followUpOn, { day: formatDay(format, application.followUpAt, now) })
      : null;
  const said = time && !time.late ? time : null;
  if (!said && !reminder) return null;
  return (
    <p className={s.when}>
      {said ? (
        <span title={said.text}>
          <span aria-hidden>{said.short}</span>
          <span className="sr-only">{said.text}</span>
        </span>
      ) : null}
      {reminder ? (
        <span title={reminder}>
          <Bell aria-hidden />
          <span className="sr-only">{reminder}</span>
        </span>
      ) : null}
    </p>
  );
}

// What the card needs now: a follow-up, a long silence, a closed post.
export function CardMarks({
  card,
  now,
  hasLetter,
}: {
  card: BoardCard;
  now: number;
  hasLetter: boolean;
}) {
  const t = useMessages("applications");
  const format = useFormat();
  const marks: { key: string; node: ReactNode }[] = [];
  const time = stageTime(card, now, t, format);
  const application = card.kind === "application" ? card.application : null;

  if (needsAction(card, now)) {
    marks.push({
      key: "follow-up",
      node: (
        <span className={cn(s.mark, paint.iris)}>
          <BellRing aria-hidden />
          {t.card.followUp}
        </span>
      ),
    });
  }
  if (time?.late) {
    marks.push({
      key: "late",
      node: (
        <span className={cn(s.mark, paint.coral)}>
          <Clock aria-hidden />
          {time.text}
          <span className="sr-only">{t.card.noReplyYet}</span>
        </span>
      ),
    });
  }
  if (application && (application.status === "rejected" || application.status === "no_reply")) {
    marks.push({
      key: "ended",
      node: (
        <span className={cn(s.mark, paint.plain)}>
          <StatusIcon status={application.status} />
          {t.statuses[application.status]}
        </span>
      ),
    });
  }
  if (card.kind === "to_apply" && card.item.closed) {
    marks.push({
      key: "closed",
      node: (
        <span className={cn(s.mark, paint.coral)}>
          <CircleSlash aria-hidden />
          {t.card.postClosed}
        </span>
      ),
    });
  }
  if (hasLetter) {
    marks.push({
      key: "letter",
      node: application ? (
        <Link
          href={`${applicationHref(application.id)}#letters`}
          aria-label={t.card.openLetter}
          className={cn(s.mark, paint.blue)}
        >
          <FileText aria-hidden />
          {t.card.letter}
        </Link>
      ) : (
        <span className={cn(s.mark, paint.blue)}>
          <FileText aria-hidden />
          {t.card.letter}
        </span>
      ),
    });
  }
  if (marks.length === 0) return null;
  return (
    <ul aria-label={t.card.about} className={s.marks}>
      {marks.map((mark) => (
        <li key={mark.key}>{mark.node}</li>
      ))}
    </ul>
  );
}
