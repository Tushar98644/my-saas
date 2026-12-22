import { Bell, BellRing, CircleSlash, Clock, FileText, type LucideIcon } from "lucide-react";
import { ViewLink } from "@/features/dashboard/components/view-link";
import type { ReactNode } from "react";
import { STATUS_ICONS } from "@/features/applications/components/status-menu";
import { formatDay } from "@/features/dashboard/components/i18n";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { followUpState } from "@/features/applications/lib/follow-up";
import { applicationHref } from "@/features/applications/lib/thread";
import { cn } from "@/lib/utils";
import { PAINT } from "@/features/dashboard/components/paint";
import { needsAction, type BoardCard } from "../board";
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
    <p className="flex items-center gap-1.75 text-[13px]/4.5 text-(--ink-2)">
      {said ? (
        <span title={said.text} className="inline-flex items-center">
          <span aria-hidden>{said.short}</span>
          <span className="sr-only">{said.text}</span>
        </span>
      ) : null}
      {reminder ? (
        <span title={reminder} className="inline-flex items-center">
          <Bell aria-hidden className="size-3.25 text-(--ink-3)" />
          <span className="sr-only">{reminder}</span>
        </span>
      ) : null}
    </p>
  );
}

const MARK =
  "inline-flex items-center gap-1.25 rounded-full bg-(--tag-soft) px-2.25 text-[12.5px]/5.5 font-semibold text-(--tag-ink)";
const MARK_ICON = "size-3.25 flex-none";

function Mark({
  paint,
  icon: Icon,
  children,
}: {
  paint: keyof typeof PAINT;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <span className={cn(MARK, PAINT[paint])}>
      <Icon aria-hidden className={MARK_ICON} />
      {children}
    </span>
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
        <Mark paint="iris" icon={BellRing}>
          {t.card.followUp}
        </Mark>
      ),
    });
  }
  if (time?.late) {
    marks.push({
      key: "late",
      node: (
        <Mark paint="coral" icon={Clock}>
          {time.text}
          <span className="sr-only">{t.card.noReplyYet}</span>
        </Mark>
      ),
    });
  }
  if (application && (application.status === "rejected" || application.status === "no_reply")) {
    marks.push({
      key: "ended",
      node: (
        <Mark paint="plain" icon={STATUS_ICONS[application.status]}>
          {t.statuses[application.status]}
        </Mark>
      ),
    });
  }
  if (card.kind === "to_apply" && card.item.closed) {
    marks.push({
      key: "closed",
      node: (
        <Mark paint="coral" icon={CircleSlash}>
          {t.card.postClosed}
        </Mark>
      ),
    });
  }
  if (hasLetter) {
    marks.push({
      key: "letter",
      node: application ? (
        <ViewLink
          href={`${applicationHref(application.id)}#letters`}
          aria-label={t.card.openLetter}
          className={cn(MARK, PAINT.blue, "font-medium underline-offset-3 hover:underline")}
        >
          <FileText aria-hidden className={MARK_ICON} />
          {t.card.letter}
        </ViewLink>
      ) : (
        <Mark paint="blue" icon={FileText}>
          {t.card.letter}
        </Mark>
      ),
    });
  }
  if (marks.length === 0) return null;
  return (
    <ul aria-label={t.card.about} className="flex flex-wrap items-center gap-1.5">
      {marks.map((mark) => (
        <li key={mark.key}>{mark.node}</li>
      ))}
    </ul>
  );
}
