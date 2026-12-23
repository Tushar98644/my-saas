"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from "react";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { JobLike } from "@/lib/api/types";
import type { Application } from "@/features/applications/lib/schema";
import { readJsonItem, writeItem } from "@/lib/browser-storage";
import type { LearnedSkips, MatchedJob, NotFitReason } from "@/features/jobs/lib/types";
import { keepLikes, readLikes } from "@/features/jobs/lib/job-likes";
import type { JobsMessages } from "@/features/dashboard/components/i18n";
import { placeParts } from "./view";

export type DeckLabel = { applied: Application | null; tailoredTitle: string | null };

export type DeckProps = {
  jobs: MatchedJob[];
  now: number;
  free: boolean;
  userId: string;
  labels: ReadonlyMap<string, DeckLabel>;
  // The job the person just tailored a resume for: it's the one on top.
  returned?: string | null;
  tailoringId: string | null;
  loggingId: string | null;
  // Pro: another page of matches follows this one.
  morePages: boolean;
  // Free: how many more jobs match than the 5 shown, so the end of the deck can say so.
  hidden?: number;
  // What the person's passes taught the ranking to leave out.
  learned?: LearnedSkips;
  onNext: () => void;
  onSave: (job: MatchedJob) => void;
  onPass: (job: MatchedJob, reason: NotFitReason) => void;
  onTailor: (job: MatchedJob) => void;
  onOpenTailored: (job: MatchedJob) => void;
  onMarkApplied: (job: MatchedJob) => void;
  onOpen: (job: MatchedJob) => void;
  // Free: a right swipe, kept in this browser but noted for the ranking.
  onPick?: (job: MatchedJob) => void;
};

// What the arrow keys need of a key press, from React or from the window.
type DeckKey = Pick<
  KeyboardEvent,
  "key" | "altKey" | "ctrlKey" | "metaKey" | "target" | "preventDefault"
>;

// How far a card is dragged before letting go sends it.
const THRESHOLD = 110;
// A drag shorter than this is a tap, so links on the card still work.
const SLOP = 8;
export const LEAVE_MS = 200;
const PICKS_KEPT = 100;

// Free can't save jobs (a Pro tool), so a right swipe on Free is kept in this browser as a pick.
const picksKey = (userId: string) => `otto-deck-picks-v1:${userId}`;
// The "It's a fit" moment shows once, on the first strong match kept; after that the picks' own Tailor buttons do.
const fitSeenKey = (userId: string) => `otto-deck-fit-seen-v1:${userId}`;

function readPicks(userId: string): string[] {
  const parsed = readJsonItem(picksKey(userId));
  return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
}

function keepPicks(userId: string, ids: readonly string[]): void {
  writeItem(picksKey(userId), JSON.stringify(ids.slice(-PICKS_KEPT)));
}

// The parts of a job a person can like on its card, each with the words the letter gets.
export function likeParts(job: MatchedJob, t: JobsMessages): JobLike[] {
  const place = placeParts(job, t)[0] ?? "";
  const skills = job.match.found.slice(0, 3).join(", ");
  const parts: JobLike[] = [
    { kind: "role", text: job.title },
    { kind: "company", text: job.company },
  ];
  if (place) parts.push({ kind: "place", text: place });
  if (skills) parts.push({ kind: "skills", text: skills });
  return parts.filter((part) => part.text.trim().length > 0);
}

const noChange = () => () => {};
const onClient = () => true;
const onServer = () => false;

function stillMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// One job at a time: what is on top, what was kept or passed, and every way to send a card (drag, arrow keys, buttons).
export function useDeck({
  jobs,
  free,
  userId,
  labels,
  returned = null,
  onSave,
  onPass,
  onPick,
}: Pick<
  DeckProps,
  "jobs" | "free" | "userId" | "labels" | "returned" | "onSave" | "onPass" | "onPick"
>) {
  const { deck: d } = useMessages("jobs");
  // What this browser kept (picks, likes) is read only once on the client, so the server's HTML matches.
  const mounted = useSyncExternalStore(noChange, onClient, onServer);
  const [pickState, setPicks] = useState<string[] | null>(null);
  const picks = pickState ?? (free && mounted ? readPicks(userId) : []);
  const [passed, setPassed] = useState<ReadonlySet<string>>(() => new Set());
  const [asking, setAsking] = useState<MatchedJob | null>(null);
  const [leaving, setLeaving] = useState<"left" | "right" | null>(null);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState("");
  const [likes, setLikes] = useState<Record<string, JobLike[]>>({});
  // The last job kept, so one tap can take it back.
  const [kept, setKept] = useState<string | null>(null);
  // A strong match just kept: the moment to offer its tailored resume.
  const [fit, setFit] = useState<MatchedJob | null>(null);
  const [first, setFirst] = useState<string | null>(null);
  const [shownJobs, setShownJobs] = useState(jobs);
  const [held, setHeld] = useState<string | null>(null);
  const start = useRef<{ x: number; moved: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const picked = (job: MatchedJob) => (free ? picks.includes(job.id) : job.saved);
  // Free's jobs come without their link (paywall.ts), so those are kept by id.
  const likeKey = (job: MatchedJob) => job.url || `job:${job.id}`;
  const likesOf = (job: MatchedJob) =>
    likes[likeKey(job)] ?? (mounted ? readLikes(likeKey(job)) : []);

  function toggleLike(target: MatchedJob, like: JobLike) {
    const current = likesOf(target);
    const next = current.some((item) => item.kind === like.kind)
      ? current.filter((item) => item.kind !== like.kind)
      : [...current, like];
    setLikes((all) => ({ ...all, [likeKey(target)]: next }));
    keepLikes(likeKey(target), next);
  }
  const waits = (job: MatchedJob) =>
    !passed.has(job.id) &&
    !picked(job) &&
    !job.closed &&
    !labels.get(job.id)?.applied &&
    job.id !== asking?.id;
  // A job picked from what's next comes to the top; the others keep their order.
  const topOf = (list: readonly MatchedJob[]) => {
    for (const id of [first, held, returned]) {
      const top = list.find((job) => job.id === id);
      if (top) return top;
    }
    return list[0];
  };
  const waiting = jobs.filter(waits);
  // A newer list may take this one's place while its top job is being read: that job stays on top.
  if (jobs !== shownJobs) {
    setShownJobs(jobs);
    setHeld(topOf(shownJobs.filter(waits))?.id ?? null);
  }
  const top = topOf(waiting);
  const deck = top ? [top, ...waiting.filter((job) => job !== top)] : waiting;
  const job = asking ? null : (deck[0] ?? null);
  const chosen = jobs.filter(picked);

  function send(direction: "left" | "right") {
    if (!job || leaving) return;
    const target = job;
    navigator.vibrate?.(8);
    const finish = () => {
      setLeaving(null);
      setDx(0);
      if (direction === "left") {
        setAsking(target);
        return;
      }
      setKept(target.id);
      if (target.match.label === "strong" && readJsonItem(fitSeenKey(userId)) !== true) {
        writeItem(fitSeenKey(userId), "true");
        setFit(target);
      }
      if (free) {
        onPick?.(target);
        const next = [...picks.filter((id) => id !== target.id), target.id];
        setPicks(next);
        keepPicks(userId, next);
        setStatus(fmt(d.picked, { company: target.company }));
      } else {
        onSave(target);
        setStatus(fmt(d.saved, { company: target.company }));
      }
    };
    if (stillMotion()) {
      finish();
      return;
    }
    setLeaving(direction);
    timer.current = setTimeout(finish, LEAVE_MS);
  }

  // Takes a job out of what was kept: a pick in this browser on Free, the saved job on Pro.
  function unkeep(id: string) {
    if (kept === id) setKept(null);
    if (free) {
      const next = picks.filter((pick) => pick !== id);
      setPicks(next);
      keepPicks(userId, next);
      return;
    }
    const current = jobs.find((item) => item.id === id);
    if (current?.saved) onSave(current);
  }

  function undo() {
    setStatus("");
    if (kept) unkeep(kept);
  }

  function pass(reason: NotFitReason) {
    if (!asking) return;
    setKept(null);
    onPass(asking, reason);
    setPassed((current) => new Set(current).add(asking.id));
    setStatus(fmt(d.passed, { company: asking.company }));
    setAsking(null);
  }

  function onKeyDown(event: DeckKey) {
    if (fit && event.key === "Escape") {
      setFit(null);
      return;
    }
    if (asking || fit || event.altKey || event.ctrlKey || event.metaKey) return;
    if ((event.target as Element).closest("input, textarea, select")) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      send("right");
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      send("left");
    }
  }

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    if (event.button !== 0 || (event.target as Element).closest("a, button")) return;
    start.current = { x: event.clientX, moved: false };
    setDragging(true);
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const from = start.current;
    if (!from) return;
    const moved = event.clientX - from.x;
    if (!from.moved && Math.abs(moved) > SLOP) {
      from.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (from.moved) setDx(moved);
  }

  function onPointerUp() {
    const from = start.current;
    start.current = null;
    setDragging(false);
    if (!from?.moved) return;
    if (dx > THRESHOLD) send("right");
    else if (dx < -THRESHOLD) send("left");
    else setDx(0);
  }

  const total = deck.length + passed.size + chosen.length;
  const offset = leaving === "right" ? 560 : leaving === "left" ? -560 : dx;

  return {
    mounted,
    deck,
    job,
    next: deck[1] ?? null,
    chosen,
    passedCount: passed.size,
    total,
    asking,
    cancelAsk: () => setAsking(null),
    fit,
    closeFit: () => setFit(null),
    status,
    kept,
    undo,
    unkeep,
    pass,
    send,
    bringUp: setFirst,
    likesOf,
    toggleLike,
    // The top card's way across: how far it is, and how sure (-1 pass, 1 keep).
    offset,
    lean: Math.max(-1, Math.min(1, offset / THRESHOLD)),
    dragging,
    onKeyDown,
    drag: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
  };
}
