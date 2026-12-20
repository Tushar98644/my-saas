"use client";

import {
  ArrowRight,
  Banknote,
  CircleX,
  Ellipsis,
  FileText,
  MapPin,
  PanelsTopLeft,
  SquareArrowOutUpRight,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { Logo } from "@/components/board/logo";
import { ROUTES } from "@/components/site/routes";
import { buttonClasses } from "@/components/ui/button";
import { Menu, type MenuEntry } from "@/components/ui/menu";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { ApplicationStatus } from "@/lib/applications/status";
import { applicationHref } from "@/lib/applications/thread";
import { cn } from "@/lib/utils";
import type { ApplicationsMessages } from "../../i18n";
import {
  cardColumn,
  cardName,
  menuStatuses,
  onward,
  type BoardCard,
  type BoardColumn,
  type CardFallbacks,
} from "./board";
import s from "./board.module.css";
import { InterviewTicket } from "./card/interview-ticket";
import { CardMarks, CardWhen } from "./card/marks";
import { stagePaint } from "./stage-paint";

export type CardAction =
  | { kind: "column"; column: BoardColumn }
  | { kind: "status"; status: ApplicationStatus }
  | { kind: "close" }
  | { kind: "delete" }
  | { kind: "remove-post"; postId: string }
  | { kind: "unsave"; jobId: string }
  | { kind: "open-copy"; copyId: string };

// What a card says about its job besides its name: each is left out when it isn't known.
export type CardFacts = {
  logo: string | null;
  place: string;
  pay: string | null;
  // The resume that went out, or the one made for the job.
  resume: string | null;
};

export type BoardCardProps = {
  card: BoardCard;
  facts: CardFacts;
  now: number;
  hasLetter: boolean;
  lifted: boolean;
  holding: boolean;
  busy: boolean;
  instructionsId: string;
  focusHandle: boolean;
  onFocused: () => void;
  onAction: (card: BoardCard, action: CardAction) => void;
  onPointerDown: (event: PointerEvent<HTMLElement>, card: BoardCard) => void;
  onHandleKeyDown: (event: KeyboardEvent<HTMLElement>, card: BoardCard) => void;
  onHandleBlur: (card: BoardCard) => void;
};

export function BoardCardView({
  card,
  facts,
  now,
  hasLetter,
  lifted,
  holding,
  busy,
  instructionsId,
  focusHandle,
  onFocused,
  onAction,
  onPointerDown,
  onHandleKeyDown,
  onHandleBlur,
}: BoardCardProps) {
  const t = useMessages("applications");
  const { card: words, board } = t;
  const titleId = useId();
  const router = useRouter();
  const articleRef = useRef<HTMLElement>(null);
  const handleRef = useRef<HTMLButtonElement>(null);
  const name = cardName(card, words);
  const next = onward(card);

  useEffect(() => {
    if (!focusHandle) return;
    handleRef.current?.focus();
    onFocused();
  }, [focusHandle, onFocused]);

  const menu: MenuEntry[] = [
    ...(next
      ? [
          {
            label: fmt(words.moveOn, { column: board.columns[next] }),
            icon: ArrowRight,
            onSelect: () => onAction(card, { kind: "column", column: next }),
          },
        ]
      : []),
    ...links(card, (href) => router.push(href), onAction, words),
    "separator",
    ...menuStatuses(card).map((status) => ({
      label: fmt(words.moveTo, { status: t.statuses[status] }),
      onSelect: () =>
        onAction(
          card,
          status === "interview"
            ? { kind: "column", column: "interview" }
            : { kind: "status", status },
        ),
    })),
    ...(card.kind === "application"
      ? [
          "separator" as const,
          {
            label: words.delete,
            icon: Trash2,
            tone: "danger" as const,
            onSelect: () => onAction(card, { kind: "delete" }),
          },
        ]
      : []),
    ...(card.kind === "to_apply" && card.item.job
      ? [
          "separator" as const,
          {
            label: words.removePost,
            icon: Trash2,
            tone: "danger" as const,
            onSelect: () => onAction(card, { kind: "unsave", jobId: card.item.job?.id ?? "" }),
          },
        ]
      : []),
    ...(card.kind === "to_apply" && card.item.postId
      ? [
          "separator" as const,
          {
            label: words.removePost,
            icon: Trash2,
            tone: "danger" as const,
            onSelect: () => onAction(card, { kind: "remove-post", postId: card.item.postId ?? "" }),
          },
        ]
      : []),
  ];

  const text = cardText(card, words);
  const roleId = `${titleId}-role`;
  const interviewAt =
    card.kind === "application" && card.application.status === "interview"
      ? card.application.interviewAt
      : null;

  return (
    <li>
      <article
        ref={articleRef}
        data-card-key={card.key}
        aria-labelledby={text.role ? `${titleId} ${roleId}` : titleId}
        aria-busy={busy || undefined}
        onPointerDown={(event) => onPointerDown(event, card)}
        onContextMenu={(event) => {
          event.preventDefault();
          articleRef.current?.querySelector<HTMLButtonElement>("[aria-haspopup=menu]")?.click();
        }}
        className={cn(s.card, holding && s.holding, lifted && s.lifted, busy && s.busy)}
      >
        <div className={s.top}>
          <button
            ref={handleRef}
            type="button"
            data-drag-handle=""
            aria-label={fmt(words.move, { name })}
            aria-describedby={instructionsId}
            aria-pressed={holding}
            onKeyDown={(event) => onHandleKeyDown(event, card)}
            onBlur={() => onHandleBlur(card)}
            className={s.handle}
          >
            <Logo company={text.company || name} src={facts.logo} className={s.logo} />
          </button>
          <div className={s.who}>
            <h4 id={text.role ? roleId : titleId}>
              {card.kind === "application" ? (
                <Link href={applicationHref(card.application.id)}>{text.role || text.name}</Link>
              ) : (
                text.role || text.name
              )}
            </h4>
            {text.role ? <p id={titleId}>{text.name}</p> : null}
          </div>
        </div>
        <div className={s.menu}>
          <Menu
            label={fmt(words.actionsFor, { name })}
            align="end"
            triggerLabel={fmt(words.moreFor, { name })}
            triggerClassName={buttonClasses({
              variant: "ghost",
              size: "icon-sm",
              className: "size-8 pointer-coarse:size-11",
            })}
            trigger={<Ellipsis aria-hidden />}
            items={menu}
          />
        </div>

        {facts.place || facts.pay || facts.resume ? (
          <ul className={s.facts}>
            {facts.pay ? (
              <li>
                <Banknote aria-hidden />
                <b>{facts.pay}</b>
              </li>
            ) : null}
            {facts.place ? (
              <li>
                <MapPin aria-hidden />
                <span>{facts.place}</span>
              </li>
            ) : null}
            {facts.resume ? (
              <li>
                <FileText aria-hidden />
                <span>{facts.resume}</span>
              </li>
            ) : null}
          </ul>
        ) : null}

        {interviewAt !== null ? <InterviewTicket at={interviewAt} now={now} /> : null}
        <CardMarks card={card} now={now} hasLetter={hasLetter} />
        <div className={s.foot}>
          <CardWhen card={card} now={now} />
          {next && isStep(next) ? (
            <button
              type="button"
              title={fmt(words.moveOn, { column: board.columns[next] })}
              aria-describedby={titleId}
              onClick={() => onAction(card, { kind: "column", column: next })}
              className={cn(s.next, stagePaint(next))}
            >
              {words.next[STEP_FROM[next]]}
            </button>
          ) : null}
        </div>
      </article>
    </li>
  );
}

// The step that leads to each stage, as the button that takes it says it: "I applied", "Got an interview".
const STEP_FROM = { applied: "to_apply", interview: "applied", offer: "interview" } as const;
const isStep = (column: BoardColumn): column is keyof typeof STEP_FROM => column in STEP_FROM;

function cardText(card: BoardCard, fallback: CardFallbacks) {
  const from = card.kind === "application" ? card.application : card.item;
  const company = from.company.trim();
  const role = from.role.trim();
  return {
    company,
    name: company || role || cardName(card, fallback),
    // Only when the company is named too; a card with one of them shows just that.
    role: company ? role : "",
  };
}

function links(
  card: BoardCard,
  go: (href: string) => void,
  onAction: (card: BoardCard, action: CardAction) => void,
  words: ApplicationsMessages["card"],
): MenuEntry[] {
  const out: MenuEntry[] = [];
  const copy = card.kind === "application" ? card.copy : card.item.copy;
  if (card.kind === "application") {
    out.push({
      label: words.view,
      icon: PanelsTopLeft,
      onSelect: () => go(applicationHref(card.application.id)),
    });
  }
  if (copy) {
    out.push({
      label: words.openCopy,
      icon: FileText,
      onSelect: () => onAction(card, { kind: "open-copy", copyId: copy.id }),
    });
  }
  // Opens Matches with that job in the tailoring step (jobs/view.ts linkedJob).
  if (card.kind === "to_apply" && card.item.job && !copy) {
    const jobId = card.item.job.id;
    out.push({
      label: words.tailor,
      icon: FileText,
      onSelect: () =>
        go(`${ROUTES.dashboardJobs}?tailor=${encodeURIComponent(jobId)}&from=applications`),
    });
  }
  const url = card.kind === "application" ? card.application.jobUrl : card.item.jobUrl;
  if (url) {
    out.push({
      label: words.openPost,
      icon: SquareArrowOutUpRight,
      onSelect: () => window.open(url, "_blank", "noopener"),
    });
  }
  if (cardColumn(card) !== "closed") {
    out.push({
      label: words.close,
      description: words.closeDetail,
      icon: CircleX,
      tone: "danger",
      onSelect: () => onAction(card, { kind: "close" }),
    });
  }
  return out;
}

export function CardGhost({ card, logo }: { card: BoardCard; logo: string | null }) {
  const words = useMessages("applications").card;
  const text = cardText(card, words);
  return (
    <div className={s.ghost}>
      <Logo company={text.company || cardName(card, words)} src={logo} className={s.logo} />
      <div className={s.who}>
        <h4>{text.role || text.name}</h4>
        {text.role ? <p>{text.name}</p> : null}
      </div>
    </div>
  );
}
