import type { Messages } from "@/i18n/messages";
import type { OttoPose } from "@/components/mascot/otto";
import { sampleFit } from "./sample-resume";
import type { BoardJob } from "../data/types";

export type Chapter = "intro" | "search" | "filter" | "fit" | "job" | "tailor" | "apply" | "track";

export const CHAPTERS = ["search", "filter", "fit", "job", "tailor", "apply", "track"] as const;

// Which side of a part Otto stands on.
export type Side = "below" | "left" | "right" | "over";

// What the tour may do to the board: the same actions a visitor has, nothing more.
export type TourBoard = {
  ready: boolean;
  jobs: readonly BoardJob[];
  openJob: BoardJob | null;
  setQ: (text: string) => void;
  setWhere: (text: string) => void;
  setSample: (on: boolean) => void;
  reset: () => Promise<unknown>;
  closePanel: () => void;
};

export type Director = {
  wait: (ms: number) => Promise<void>;
  // Otto says a line, in a pose, standing beside the part named by `near`.
  say: (text: string, pose?: OttoPose, near?: string, side?: Side) => void;
  chapter: (c: Chapter) => void;
  point: (selector: string) => Promise<void>;
  click: (selector: string) => Promise<void>;
  type: (selector: string, text: string, set: (value: string) => void) => Promise<void>;
  scrollTo: (selector: string, offset?: number) => Promise<void>;
  stand: (selector: string, side?: Side) => void;
  hidePaw: () => void;
  // Shows a job landing in the applications board; null takes it away.
  track: (job: BoardJob | null) => void;
  board: () => TourBoard;
};

// How much an open job has to show: its pay, workplace, type and level first, then its logo and some skills.
function fullness(job: BoardJob): number {
  const facts = [job.pay, job.workplace, job.type, job.level].filter(Boolean).length;
  return facts * 10 + (job.logo ? 3 : 0) + Math.min(job.skills.length, 3);
}

// The job the tour opens: the fullest one in the list, the best fit of equals, so the first job a visitor sees open has
// no gaps. Null for an empty list.
function tourJob(jobs: readonly BoardJob[]): BoardJob | null {
  return jobs.reduce<BoardJob | null>((best, job) => {
    if (!best) return job;
    const more = fullness(job) - fullness(best) || sampleFit(job) - sampleFit(best);
    return more > 0 ? job : best;
  }, null);
}

// About 45 seconds. Every click lands on a real control and every list is the real board's answer.
export async function playTour(d: Director, t: Messages["boardHome"]["tour"]): Promise<void> {
  const b = () => d.board();
  await d.scrollTo("#board-top", 200);

  d.chapter("intro");
  d.say(t.say1, "wave", "#board-search-form");
  await d.wait(3600);

  d.chapter("search");
  d.say(t.say2, "point", "#board-search-form");
  b().setWhere("");
  await d.type("#board-q", "product designer", (v) => b().setQ(v));
  await d.click("#board-search");
  await d.wait(1500);

  d.chapter("filter");
  await d.scrollTo("#board-list", 150);
  d.say(t.say3, "read", "#board-rail", "over");
  // These two leave jobs that say their type and their pay, so the one opened next has every fact filled in.
  await d.click("#type-full_time");
  await d.wait(1200);
  await d.click("#pay");
  await d.wait(1600);

  d.chapter("fit");
  d.say(t.say4, "point", "#board-rail", "over");
  // Only the tour turns the sample resume on: the Best fit button itself asks a visitor for their resume.
  await d.point("#board-fit");
  b().setSample(true);
  await d.wait(3400);

  d.chapter("job");
  d.say(t.say5, "read", "#board-rail", "over");
  const id = tourJob(b().jobs)?.id;
  await d.click(`${id ? `[data-job="${id}"]` : "[data-job]"} h3 button`);
  await d.wait(900);
  d.stand("#board-panel", "below");
  await d.wait(2600);
  d.say(t.say6, "point", "#board-panel");
  await d.point("#panel-pro");
  await d.wait(2400);

  d.chapter("tailor");
  d.say(t.say7, "think", "#board-panel", "below");
  await d.click("#panel-tab-tailor");
  d.hidePaw();
  await d.wait(5800);

  d.chapter("apply");
  d.say(t.say8, "point", "#board-panel", "below");
  await d.click("#panel-tab-apply");
  await d.wait(2600);
  await d.click("#panel-apply-ext");
  d.hidePaw();
  await d.wait(500);
  d.say(t.say9, "cheer", "#apply-window", "left");
  await d.wait(8200);
  document.getElementById("apply-backdrop")?.click();
  await d.wait(400);

  d.chapter("track");
  d.track(b().openJob);
  await d.wait(300);
  d.say(t.say10, "cheer", "#board-tracker", "left");
  await d.wait(2500);
  d.track(null);

  b().closePanel();
  b().setSample(false);
  await b().reset();
  await d.scrollTo("#board-top", 200);
  d.say(t.say11, "wave", "#board-search-form");
  await d.point("#board-q");
  await d.wait(2800);
  d.hidePaw();
}
