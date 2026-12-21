"use client";

import { ChevronDown, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useEffectEvent, useId, useMemo, useRef, useState } from "react";
import { errorMessage } from "@/features/account/components/errors";
import { roomForApplication } from "@/features/account/components/pro-tools";
import { ROUTES } from "@/components/site/routes";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { undoToast } from "@/components/ui/undo-toast";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { Application } from "@/features/applications/lib/schema";
import { copyLetter, writingsByApplication } from "@/features/applications/lib/thread";
import { savedPostFromHash } from "@/features/extension/lib/links";
import { resumeTitle } from "@/features/resume/lib/ops";
import type { Resume } from "@/features/resume/lib/schema";
import { cn } from "@/lib/utils";
import type { Writing } from "@/features/letters/lib/schema";
import { payLine, useJobFacts } from "@/features/jobs/components/use-job-facts";
import { defaultResumeId, placeOnly } from "@/features/jobs/components/view";
import { sentLine } from "../copy";
import { useStudioActions } from "@/features/dashboard/components/use-studio-actions";
import {
  addApplication,
  changeApplication,
  commitDelete,
  hideApplication,
  restoreApplication,
} from "../use-applications";
import { formatDay } from "@/features/dashboard/components/i18n";
import {
  BOARD_COLUMNS,
  boardColumns,
  canDrop,
  cardColumn,
  columnOf,
  COLUMN_PAGE,
  createBody,
  interviewClock,
  planDrop,
  planStatus,
  type BoardCard,
  type BoardColumn,
  type Move,
  type ToApplyItem,
} from "./board";
import { BoardCardView, CardGhost, type CardAction, type CardFacts } from "./board-card";
import { MovePopover, type MoveAnswer, type MoveAsk } from "./move-popover";
import { STEP_PILL, stagePaint } from "./stage-paint";
import {
  hideSavedJob,
  hideSavedPost,
  removeSavedJob,
  removeSavedPost,
  restoreSavedJobs,
  restoreSavedPosts,
} from "./use-board-extras";
import { useBoardDrag, type DragMode, type DropPoint } from "./use-board-drag";

// The four stages stand side by side; closed ones wait under them.
const STAGES = BOARD_COLUMNS.filter((name) => name !== "closed");

const COUNT =
  "min-w-5.5 rounded-full px-1.75 text-center text-[13px]/5 font-semibold text-(--tag-ink) tabular-nums";
// Where the card would land: a dashed line in the stage's paint.
const OVER = "outline-2 outline-(--tag) outline-dashed";
// A long lane scrolls inside itself and ends with the screen. The edges leave room for a card's focus ring.
const LANE =
  "lg:-m-0.75 lg:max-h-[max(380px,calc(100dvh-420px))] lg:overflow-y-auto lg:overscroll-contain lg:p-0.75";

type MoveMode = DragMode | "menu";

function sentAt(): number {
  return Date.now();
}

export type ApplicationsBoardProps = {
  applications: readonly Application[];
  resumes: readonly Resume[];
  toApply: readonly ToApplyItem[];
  writings: readonly Writing[];
  now: number;
  // The stage the address asked for: shown first on a phone, scrolled to when the columns don't all fit.
  focus?: BoardColumn;
  onNeedsDetails: (resumeId: string | null) => void;
};

export function ApplicationsBoard({
  applications,
  resumes,
  toApply,
  writings,
  now,
  focus,
  onNeedsDetails,
}: ApplicationsBoardProps) {
  const t = useMessages("applications");
  const { board, page } = t;
  const format = useFormat();
  const actions = useStudioActions();
  const instructionsId = useId();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [linkedPost] = useState(() =>
    typeof window === "undefined" ? null : savedPostFromHash(window.location.hash),
  );
  const [tab, setTab] = useState<BoardColumn>(
    linkedPost ? "to_apply" : (focus ?? (applications.length > 0 ? "applied" : "to_apply")),
  );
  const [closedOpen, setClosedOpen] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  // A link from Otto for Chrome (#saved-<id>) lands on that job's card.
  const [focusKey, setFocusKey] = useState<string | null>(linkedPost ? `post:${linkedPost}` : null);
  const [ask, setAsk] = useState<MoveAsk | null>(null);
  const [shown, setShown] = useState<Partial<Record<BoardColumn, number>>>({});
  // A stage tab brings its column into view inside the board's own scroller, not the page.
  useEffect(() => {
    const scroller = scrollerRef.current;
    const column = focus
      ? scroller?.querySelector<HTMLElement>(`section[data-drop-target="${focus}"]`)
      : null;
    if (!scroller || !column || scroller.scrollWidth <= scroller.clientWidth) return;
    const left = column.getBoundingClientRect().left - scroller.getBoundingClientRect().left;
    scroller.scrollTo({ left: scroller.scrollLeft + left });
  }, [focus]);

  const columns = useMemo(
    () => boardColumns(applications, toApply, resumes, now),
    [applications, toApply, resumes, now],
  );
  const jobs = useMessages("jobs");
  const { factsOf, logoOf } = useJobFacts(
    [...applications.map(({ jobId }) => jobId), ...toApply.map(({ jobId }) => jobId)].filter(
      (id) => id !== null,
    ),
    [...applications, ...toApply].map(({ company }) => company),
  );
  const titles = useMemo(
    () => new Map(resumes.map((resume) => [resume.id, { title: resumeTitle(resume) }])),
    [resumes],
  );
  function cardFacts(card: BoardCard): CardFacts {
    const from = card.kind === "application" ? card.application : card.item;
    const facts = factsOf(from.jobId);
    const location = (card.kind === "to_apply" && card.item.job?.location) || (facts?.place ?? "");
    const remote = facts?.workplace === "remote" ? jobs.cards.remote : "";
    return {
      logo: facts?.logo ?? logoOf(from.company),
      place: [remote, placeOnly({ location })].filter(Boolean).join(", "),
      pay: payLine(facts?.pay ?? null, jobs),
      resume:
        card.kind === "to_apply"
          ? card.item.copy
            ? resumeTitle(card.item.copy)
            : null
          : card.application.resumeId
            ? fmt(t.card.sent, { title: sentLine(card.application, titles, t) })
            : null,
    };
  }
  const letters = useMemo(
    () => writingsByApplication(applications, writings),
    [applications, writings],
  );
  const fallback = useMemo(() => {
    const id = defaultResumeId(resumes);
    return resumes.find((resume) => resume.id === id) ?? null;
  }, [resumes]);

  function hasLetter(card: BoardCard): boolean {
    const copy = card.kind === "application" ? card.copy : card.item.copy;
    if (copyLetter(copy)) return true;
    if (card.kind !== "application") return false;
    return (letters.get(card.application.id) ?? []).some((writing) => writing.kind === "letter");
  }

  function anchorOf(card: BoardCard, point: DropPoint): { x: number; y: number } {
    if (point) return point;
    const box = document
      .querySelector(`[data-card-key="${CSS.escape(card.key)}"]`)
      ?.getBoundingClientRect();
    return box
      ? { x: box.left + box.width / 2, y: box.bottom }
      : { x: window.innerWidth / 2, y: window.innerHeight / 3 };
  }

  function remove(application: Application) {
    hideApplication(application);
    drag.announce(fmt(board.deletedSr, { name: application.company }));
    undoToast({
      title: board.deleted,
      description: application.company,
      onUndo: () => restoreApplication(application),
      onCommit: (options) => {
        commitDelete(application, options).catch((error: unknown) =>
          toast({ title: board.cantDelete, description: errorMessage(error), variant: "error" }),
        );
      },
    });
  }

  async function create(
    card: Extract<BoardCard, { kind: "to_apply" }>,
    answer: MoveAnswer,
    mode: MoveMode,
  ) {
    if (!(await roomForApplication(applications.length))) return;
    const body = createBody(
      card.item,
      answer.status,
      sentAt(),
      fallback,
      answer.interviewAt,
      answer.interviewTime,
    );
    if (!body) {
      onNeedsDetails(card.item.copy?.id ?? null);
      return;
    }
    setBusyKey(card.key);
    try {
      const application = await addApplication(body);
      drag.announce(
        fmt(board.movedSr, { name: application.company, status: t.statuses[answer.status] }),
      );
      if (mode === "keyboard") setFocusKey(`application:${application.id}`);
      undoToast({
        title:
          answer.status === "applied"
            ? fmt(board.markedAt, { company: application.company })
            : fmt(board.moved, { name: application.company, status: t.statuses[answer.status] }),
        description:
          application.followUpAt === null
            ? undefined
            : fmt(board.remind, {
                day: formatDay(format, application.followUpAt, application.followUpAt),
              }),
        onUndo: () => {
          hideApplication(application);
          commitDelete(application, { keepalive: false }).catch((error: unknown) =>
            toast({ title: board.cantUndo, description: errorMessage(error), variant: "error" }),
          );
        },
      });
    } catch (error) {
      toast({ title: board.cantLog, description: errorMessage(error), variant: "error" });
    } finally {
      setBusyKey(null);
    }
  }

  function changeStatus(application: Application, answer: MoveAnswer, mode: MoveMode) {
    const name = application.company || application.role || board.it;
    drag.announce(fmt(board.movedSr, { name, status: t.statuses[answer.status] }));
    if (mode === "keyboard") setFocusKey(`application:${application.id}`);
    changeApplication(application, {
      status: answer.status,
      ...(answer.status === "interview"
        ? { interviewAt: answer.interviewAt, ...interviewClock(answer.interviewTime) }
        : {}),
    }).catch((error: unknown) => {
      drag.announce(fmt(board.backIn, { name, status: t.statuses[application.status] }));
      toast({ title: board.cantMove, description: errorMessage(error), variant: "error" });
    });
  }

  function run(move: Move, mode: MoveMode, point: DropPoint, answer?: MoveAnswer) {
    if (move.kind === "none") return;
    if (move.kind === "ask") {
      setAsk({ card: move.card, column: move.column, anchor: anchorOf(move.card, point) });
      return;
    }
    if (move.kind === "delete") {
      remove(move.application);
      return;
    }
    showStage(columnOf(move.status));
    const reply = answer ?? {
      status: move.status,
      interviewAt: null,
      interviewTime: null,
    };
    if (move.kind === "status") changeStatus(move.application, reply, mode);
    else void create({ kind: "to_apply", key: move.item.key, item: move.item }, reply, mode);
  }

  // A phone shows one stage at a time, and closed ones sit folded under the board.
  function showStage(name: BoardColumn) {
    if (name === "closed") setClosedOpen(true);
    else setTab(name);
  }

  function onAction(card: BoardCard, action: CardAction) {
    switch (action.kind) {
      case "column":
        run(planDrop(card, action.column), "menu", null);
        return;
      case "status":
        run(planStatus(card, action.status), "menu", null);
        return;
      case "close":
        setAsk({ card, column: "closed", anchor: anchorOf(card, null) });
        return;
      case "delete":
        if (card.kind === "application") remove(card.application);
        return;
      case "remove-post":
        removePost(card, action.postId);
        return;
      case "unsave":
        unsave(card, action.jobId);
        return;
      case "open-copy":
        actions.open(action.copyId, "download");
        return;
    }
  }

  function unsave(card: BoardCard, jobId: string) {
    const name = card.kind === "to_apply" ? card.item.company || card.item.role : "";
    hideSavedJob(jobId);
    drag.announce(fmt(board.removedSr, { name: name || board.theJob }));
    undoToast({
      title: board.removed,
      description: name || undefined,
      onUndo: restoreSavedJobs,
      onCommit: () => {
        removeSavedJob(jobId).catch((error: unknown) =>
          toast({ title: board.cantRemove, description: errorMessage(error), variant: "error" }),
        );
      },
    });
  }

  function removePost(card: BoardCard, postId: string) {
    const name = card.kind === "to_apply" ? card.item.company || card.item.role : "";
    hideSavedPost(postId);
    drag.announce(fmt(board.removedSr, { name: name || board.theJob }));
    undoToast({
      title: board.removed,
      description: name || undefined,
      onUndo: restoreSavedPosts,
      onCommit: (options) => {
        removeSavedPost(postId, options).catch((error: unknown) =>
          toast({
            title: board.cantRemove,
            description: errorMessage(error),
            variant: "error",
          }),
        );
      },
    });
  }

  const drag = useBoardDrag({
    onDrop: (card, target, mode, point) => run(planDrop(card, target), mode, point),
    onKeyboardTarget: (target) => {
      if (target !== "delete" && target !== "closed") setTab(target);
    },
    scrollerRef,
  });
  const { held, announce, ghostRef } = drag;
  const clearFocus = useCallback(() => setFocusKey(null), []);
  function cancelAsk() {
    setAsk(null);
    announce(board.leftWhere);
  }

  function answerAsk(answer: MoveAnswer) {
    if (!ask) return;
    const { card } = ask;
    setAsk(null);
    run(planStatus(card, answer.status), "menu", null, answer);
  }

  function cardList(name: BoardColumn) {
    const cards = columns[name];
    const limit = shown[name] ?? COLUMN_PAGE;
    if (cards.length === 0)
      return (
        <>
          <p className={cn("text-[13.5px]/[1.45] text-(--ink-2)", name !== "closed" && "lg:px-2")}>
            <span className="sr-only">
              {fmt(board.nothingIn, { column: board.columns[name] })}.{" "}
            </span>
            {board.hints[name]}
          </p>
          {name === "to_apply" ? (
            <Link
              href={ROUTES.dashboardJobs}
              className={cn(STEP_PILL, "mx-2 mt-2.5 mb-1 self-start bg-white max-lg:mx-0")}
            >
              {page.ways.jobsCta}
            </Link>
          ) : null}
        </>
      );
    return (
      <div className={name === "closed" ? undefined : LANE}>
        <ul
          className={cn(
            "grid gap-2",
            name === "closed"
              ? "grid-cols-[repeat(auto-fill,minmax(240px,1fr))] items-start"
              : "grid-cols-1 min-[600px]:max-lg:grid-cols-2 min-[600px]:max-lg:items-start",
          )}
        >
          {cards.slice(0, limit).map((card) => (
            <BoardCardView
              key={card.key}
              card={card}
              facts={cardFacts(card)}
              now={now}
              hasLetter={hasLetter(card)}
              lifted={held?.mode === "pointer" && held.card.key === card.key}
              holding={held?.mode === "keyboard" && held.card.key === card.key}
              busy={busyKey === card.key}
              instructionsId={instructionsId}
              focusHandle={focusKey === card.key}
              onFocused={clearFocus}
              onAction={onAction}
              onPointerDown={drag.onCardPointerDown}
              onHandleKeyDown={drag.onHandleKeyDown}
              onHandleBlur={drag.onHandleBlur}
            />
          ))}
        </ul>
        {cards.length > limit ? (
          <LoadMore
            key={limit}
            label={fmt(board.loadMore, { count: format.number(cards.length - limit) })}
            onMore={() => setShown((now) => ({ ...now, [name]: limit + COLUMN_PAGE }))}
          />
        ) : null}
      </div>
    );
  }

  const isOver = (name: BoardColumn) =>
    held !== null && held.target === name && canDrop(held.card, name);
  const isBlocked = (name: BoardColumn) =>
    held !== null && name !== cardColumn(held.card) && !canDrop(held.card, name);

  return (
    <div className="flex flex-col gap-4 max-lg:gap-5">
      <p id={instructionsId} className="sr-only">
        {board.instructions}
      </p>
      <p aria-live="polite" className="sr-only">
        {drag.announcement}
      </p>

      <div
        role="group"
        aria-label={board.stage}
        className="sticky top-0 z-5 -mx-4 grid grid-cols-4 gap-2 bg-(--page) px-4 py-2 lg:hidden"
      >
        {STAGES.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={held ? held.target === name : tab === name}
            data-drop-target={held ? name : undefined}
            onClick={() => setTab(name)}
            className={cn(
              "grid min-w-0 gap-px rounded-xl border border-t-3 border-(--line) border-t-(--tag) bg-white px-1 pt-2 pb-2.25 text-center text-[14px]/4.5 text-(--ink-2) aria-pressed:border-(--tag) aria-pressed:bg-(--tag-soft) aria-pressed:font-semibold aria-pressed:text-(--tag-ink)",
              stagePaint(name),
            )}
          >
            <b className="text-[18px]/6 font-semibold text-(--ink) tabular-nums">
              {format.number(columns[name].length)}
            </b>
            <span className="truncate">{board.columns[name]}</span>
          </button>
        ))}
      </div>

      <div ref={scrollerRef} className="min-w-0">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-4">
          {STAGES.map((name) => (
            <section
              key={name}
              aria-labelledby={`${instructionsId}-${name}`}
              data-drop-target={name}
              data-off={name !== tab || undefined}
              className={cn(
                "flex min-w-0 flex-col transition-[background-color,opacity] max-lg:data-off:hidden lg:min-h-42 lg:rounded-2xl lg:bg-[color-mix(in_srgb,var(--tag-soft)_52%,var(--page))] lg:p-2",
                stagePaint(name),
                isOver(name) && OVER,
                isBlocked(name) && "opacity-45",
              )}
            >
              <header className="flex items-center gap-2 px-2 pt-1 pb-2.5 max-lg:hidden">
                <h3
                  id={`${instructionsId}-${name}`}
                  className="text-[15px]/5.5 font-semibold text-(--ink)"
                >
                  {board.columns[name]}
                </h3>
                <span className={cn(COUNT, "bg-white")}>{format.number(columns[name].length)}</span>
              </header>
              {cardList(name)}
            </section>
          ))}
        </div>
      </div>

      <section
        aria-labelledby={`${instructionsId}-closed`}
        data-drop-target="closed"
        className={cn(
          "rounded-2xl border border-(--line) bg-white transition-[background-color,border-color]",
          stagePaint("closed"),
          isOver("closed") && [OVER, "border-(--ink-3) bg-[#f0f0f2]"],
        )}
      >
        <h3>
          <button
            type="button"
            aria-expanded={closedOpen}
            aria-controls={`${instructionsId}-closed-list`}
            onClick={() => setClosedOpen((open) => !open)}
            className="group flex min-h-11.5 w-full items-center gap-2.5 rounded-2xl px-4 text-left text-[15px]/5.5 font-semibold text-(--ink)"
          >
            <span id={`${instructionsId}-closed`}>{board.columns.closed}</span>
            <span className={cn(COUNT, "bg-(--tag-soft)")}>
              {format.number(columns.closed.length)}
            </span>
            <small className="text-[13.5px] font-normal text-(--ink-2)">{board.closedHint}</small>
            <span className="sr-only">{closedOpen ? board.hideClosed : board.showClosed}</span>
            <ChevronDown
              aria-hidden
              className="ml-auto size-4.5 flex-none text-(--ink-3) transition-[rotate] duration-200 group-aria-expanded:rotate-180"
            />
          </button>
        </h3>
        <div id={`${instructionsId}-closed-list`} hidden={!closedOpen} className="px-3 pt-0.5 pb-3">
          {closedOpen ? cardList("closed") : null}
        </div>
      </section>

      {held?.mode === "pointer" && held.card.kind === "application" ? (
        <div
          data-drop-target="delete"
          data-over={held.target === "delete" || undefined}
          className="fixed bottom-6 left-1/2 z-40 flex h-12.5 -translate-x-1/2 items-center gap-2.25 rounded-full border-2 border-dashed border-(--paint-coral) bg-white px-5.5 text-[15px] font-medium text-(--paint-coral-ink) data-over:border-solid data-over:bg-(--paint-coral-soft)"
        >
          <Trash2 aria-hidden className="size-4.25" />
          {board.dropDelete}
        </div>
      ) : null}

      {drag.ghost && held ? (
        <div
          ref={ghostRef}
          aria-hidden
          className="pointer-events-none fixed top-0 left-0 z-50"
          style={{ width: drag.ghost.width }}
        >
          <CardGhost card={held.card} logo={cardFacts(held.card).logo} />
        </div>
      ) : null}

      {ask ? <MovePopover ask={ask} onAnswer={answerAsk} onCancel={cancelAsk} /> : null}
    </div>
  );
}

// More cards come by themselves when the end of the lane is reached; the button is there for the keyboard.
function LoadMore({ label, onMore }: { label: string; onMore: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const more = useEffectEvent(onMore);
  useEffect(() => {
    const end = ref.current;
    if (!end) return;
    const seen = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) more();
    });
    seen.observe(end);
    return () => seen.disconnect();
  }, []);
  return (
    <div ref={ref} className="mt-1.5">
      <Button variant="ghost" size="sm" onClick={onMore}>
        {label}
      </Button>
    </div>
  );
}
