"use client";

import { ChevronDown, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useEffectEvent, useId, useMemo, useRef, useState } from "react";
import { errorMessage } from "@/components/account/errors";
import { roomForApplication } from "@/components/account/pro-tools";
import { ROUTES } from "@/components/site/routes";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { undoToast } from "@/components/ui/undo-toast";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { Application } from "@/lib/applications/schema";
import { copyLetter, writingsByApplication } from "@/lib/applications/thread";
import { savedPostFromHash } from "@/lib/extension/links";
import { resumeTitle } from "@/lib/resume/ops";
import type { Resume } from "@/lib/resume/schema";
import { cn } from "@/lib/utils";
import type { Writing } from "@/lib/writings/schema";
import { payLine, useJobFacts } from "../../jobs/use-job-facts";
import { defaultResumeId, placeOnly } from "../../jobs/view";
import { sentLine } from "../copy";
import { useStudioActions } from "../../use-studio-actions";
import {
  addApplication,
  changeApplication,
  commitDelete,
  hideApplication,
  restoreApplication,
} from "../use-applications";
import { formatDay } from "../../i18n";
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
import s from "./board.module.css";
import { MovePopover, type MoveAnswer, type MoveAsk } from "./move-popover";
import { stagePaint } from "./stage-paint";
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
          <p className={s.none}>
            <span className="sr-only">
              {fmt(board.nothingIn, { column: board.columns[name] })}.{" "}
            </span>
            {board.hints[name]}
          </p>
          {name === "to_apply" ? (
            <Link href={ROUTES.dashboardJobs} className={cn(s.next, s.go)}>
              {page.ways.jobsCta}
            </Link>
          ) : null}
        </>
      );
    return (
      <div className={s.lane}>
        <ul className={s.list}>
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
    <div className={s.board}>
      <p id={instructionsId} className="sr-only">
        {board.instructions}
      </p>
      <p aria-live="polite" className="sr-only">
        {drag.announcement}
      </p>

      <div role="group" aria-label={board.stage} className={s.tabs}>
        {STAGES.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={held ? held.target === name : tab === name}
            data-drop-target={held ? name : undefined}
            onClick={() => setTab(name)}
            className={stagePaint(name)}
          >
            <b>{format.number(columns[name].length)}</b>
            <span>{board.columns[name]}</span>
          </button>
        ))}
      </div>

      <div ref={scrollerRef} className={s.scroller}>
        <div className={s.columns}>
          {STAGES.map((name) => (
            <section
              key={name}
              aria-labelledby={`${instructionsId}-${name}`}
              data-drop-target={name}
              data-off={name !== tab || undefined}
              className={cn(
                s.column,
                stagePaint(name),
                isOver(name) && s.over,
                isBlocked(name) && s.blocked,
              )}
            >
              <header>
                <h3 id={`${instructionsId}-${name}`}>{board.columns[name]}</h3>
                <span className={s.count}>{format.number(columns[name].length)}</span>
              </header>
              {cardList(name)}
            </section>
          ))}
        </div>
      </div>

      <section
        aria-labelledby={`${instructionsId}-closed`}
        data-drop-target="closed"
        className={cn(s.closed, stagePaint("closed"), isOver("closed") && s.over)}
      >
        <h3 className={s.closedHead}>
          <button
            type="button"
            aria-expanded={closedOpen}
            aria-controls={`${instructionsId}-closed-list`}
            onClick={() => setClosedOpen((open) => !open)}
          >
            <span id={`${instructionsId}-closed`}>{board.columns.closed}</span>
            <span className={s.count}>{format.number(columns.closed.length)}</span>
            <small>{board.closedHint}</small>
            <span className="sr-only">{closedOpen ? board.hideClosed : board.showClosed}</span>
            <ChevronDown aria-hidden />
          </button>
        </h3>
        <div id={`${instructionsId}-closed-list`} hidden={!closedOpen} className={s.closedBody}>
          {closedOpen ? cardList("closed") : null}
        </div>
      </section>

      {held?.mode === "pointer" && held.card.kind === "application" ? (
        <div
          data-drop-target="delete"
          data-over={held.target === "delete" || undefined}
          className={s.bin}
        >
          <Trash2 aria-hidden />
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
    <div ref={ref} className={s.load}>
      <Button variant="ghost" size="sm" onClick={onMore}>
        {label}
      </Button>
    </div>
  );
}
