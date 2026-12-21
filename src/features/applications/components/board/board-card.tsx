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
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Logo } from "@/features/board/components/logo";
import { ROUTES } from "@/components/site/routes";
import { buttonClasses } from "@/components/ui/button";
import { Menu, type MenuEntry } from "@/components/ui/menu";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { ApplicationStatus } from "@/features/applications/lib/status";
import { applicationHref } from "@/features/applications/lib/thread";
import { cn } from "@/lib/utils";
import type { ApplicationsMessages } from "@/features/dashboard/components/i18n";
import {
  cardColumn,
  cardName,
  menuStatuses,
  onward,
  type BoardCard,
  type BoardColumn,
  type CardFallbacks,
} from "./board";
import { InterviewTicket } from "./card/interview-ticket";
import { CardMarks, CardWhen } from "./card/marks";
import { STEP_PILL, stagePaint } from "./stage-paint";

const LOGO = "size-8.5 rounded-[9px] text-[14px] [&_img]:size-6.5";
const TITLE = "line-clamp-2 text-[14.5px]/4.75 font-semibold wrap-anywhere text-wrap text-(--ink)";
const COMPANY = "truncate text-[13.5px]/4.5 text-(--ink-2)";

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
        className={cn(
          "relative flex flex-col gap-2 rounded-xl border border-(--line) bg-white px-3 py-2.75 transition-[border-color,box-shadow] hover:border-[#b9bcc8] pointer-fine:cursor-grab",
          holding && "border-(--ink) shadow-[0_0_0_1px_var(--ink)]",
          lifted && "border-dashed border-[#b9bcc8] bg-transparent *:invisible",
          busy && "opacity-65",
        )}
      >
        <div className="flex items-start gap-2.5 pr-7">
          <button
            ref={handleRef}
            type="button"
            data-drag-handle=""
            aria-label={fmt(words.move, { name })}
            aria-describedby={instructionsId}
            aria-pressed={holding}
            onKeyDown={(event) => onHandleKeyDown(event, card)}
            onBlur={() => onHandleBlur(card)}
            className="flex-none cursor-grab touch-none rounded-[9px]"
          >
            <Logo company={text.company || name} src={facts.logo} className={LOGO} />
          </button>
          <div className="min-w-0">
            <h4 id={text.role ? roleId : titleId} className={TITLE}>
              {card.kind === "application" ? (
                <Link
                  href={applicationHref(card.application.id)}
                  className="underline-offset-3 hover:underline"
                >
                  {text.role || text.name}
                </Link>
              ) : (
                text.role || text.name
              )}
            </h4>
            {text.role ? (
              <p id={titleId} className={COMPANY}>
                {text.name}
              </p>
            ) : null}
          </div>
        </div>
        <div className="absolute top-1 right-1 [&_button]:text-(--ink-3) [&_button]:hover:text-(--ink) [&_button]:aria-expanded:text-(--ink)">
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
          <ul className="flex flex-wrap gap-x-3 gap-y-0.5 text-[13px]/4.5 text-(--ink-2)">
            {facts.pay ? (
              <Fact icon={Banknote}>
                <b className="font-semibold text-(--ink) tabular-nums">{facts.pay}</b>
              </Fact>
            ) : null}
            {facts.place ? (
              <Fact icon={MapPin}>
                <span className="truncate">{facts.place}</span>
              </Fact>
            ) : null}
            {facts.resume ? (
              <Fact icon={FileText}>
                <span className="truncate">{facts.resume}</span>
              </Fact>
            ) : null}
          </ul>
        ) : null}

        {interviewAt !== null ? <InterviewTicket at={interviewAt} now={now} /> : null}
        <CardMarks card={card} now={now} hasLetter={hasLetter} />
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 empty:hidden">
          <CardWhen card={card} now={now} />
          {next && isStep(next) ? (
            <button
              type="button"
              title={fmt(words.moveOn, { column: board.columns[next] })}
              aria-describedby={titleId}
              onClick={() => onAction(card, { kind: "column", column: next })}
              className={cn(STEP_PILL, "ml-auto", stagePaint(next))}
            >
              {words.next[STEP_FROM[next]]}
            </button>
          ) : null}
        </div>
      </article>
    </li>
  );
}

function Fact({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <li className="flex max-w-full min-w-0 items-center gap-1.25">
      <Icon aria-hidden className="size-3.25 flex-none text-(--ink-3)" />
      {children}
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
    <div className="flex items-start gap-2.5 rounded-xl border border-(--ink) bg-white px-3 py-2.75 shadow-[0_12px_28px_-12px_rgb(17_17_17/0.28)]">
      <Logo company={text.company || cardName(card, words)} src={logo} className={LOGO} />
      <div className="min-w-0">
        <h4 className={TITLE}>{text.role || text.name}</h4>
        {text.role ? <p className={COMPANY}>{text.name}</p> : null}
      </div>
    </div>
  );
}
