import type { Messages } from "@/i18n/messages";
import type { OttoPose } from "@/components/mascot/otto";
import type { Side } from "./otto-director";

export type Chapter = "intro" | "search" | "filter" | "fit" | "job" | "tailor" | "apply" | "track";

export const CHAPTERS = ["search", "filter", "fit", "job", "tailor", "apply", "track"] as const;

// What the tour may do to the board: the same actions a visitor has, nothing more.
export type DirectorBoard = {
  ready: boolean;
  setQ: (text: string) => void;
  setWhere: (text: string) => void;
  reset: () => Promise<unknown>;
  setSample: (on: boolean) => void;
  // The job to open, by id (tour-job.ts), of those listed now.
  pickJob: () => string | null;
  setPlaying: (on: boolean) => void;
  closePanel: () => void;
  setApplying: (on: boolean) => void;
  track: () => Promise<void>;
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
  board: () => DirectorBoard;
};

// About 45 seconds. Every click lands on a real control and every list is the real board's answer.
export async function playTour(d: Director, t: Messages["board"]["tour"]): Promise<void> {
  const b = () => d.board();
  b().setPlaying(false);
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
  const id = b().pickJob();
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
  b().setPlaying(true);
  d.hidePaw();
  await d.wait(5800);

  d.chapter("apply");
  b().setPlaying(false);
  d.say(t.say8, "point", "#board-panel", "below");
  await d.click("#panel-tab-apply");
  await d.wait(2600);
  await d.click("#panel-apply-ext");
  d.hidePaw();
  await d.wait(500);
  d.say(t.say9, "cheer", "#apply-window", "left");
  await d.wait(8200);
  b().setApplying(false);
  await d.wait(400);

  d.chapter("track");
  const tracked = b().track();
  await d.wait(300);
  d.say(t.say10, "cheer", "#board-tracker", "left");
  await tracked;

  b().setPlaying(false);
  b().closePanel();
  b().setSample(false);
  await b().reset();
  await d.scrollTo("#board-top", 200);
  d.say(t.say11, "wave", "#board-search-form");
  await d.point("#board-q");
  await d.wait(2800);
  d.hidePaw();
}
