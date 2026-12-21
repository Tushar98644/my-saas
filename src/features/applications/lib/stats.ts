import type { Application } from "./schema";
import { isStage, stageIndex } from "./status";

type Counted = Pick<Application, "status" | "stageReached">;

export type Outcome = { interviewed: boolean; offered: boolean };

export function outcomeOf(application: Counted): Outcome {
  const reached = Math.max(
    stageIndex(application.stageReached),
    isStage(application.status) ? stageIndex(application.status) : 0,
  );
  return {
    interviewed: reached >= stageIndex("interview"),
    offered: reached >= stageIndex("offer"),
  };
}

export type Tally = {
  applications: number;
  interviews: number;
  offers: number;
  waiting: number;
};

export function tally(list: readonly Counted[]): Tally {
  const counts: Tally = { applications: 0, interviews: 0, offers: 0, waiting: 0 };
  for (const application of list) {
    const outcome = outcomeOf(application);
    counts.applications += 1;
    if (outcome.interviewed) counts.interviews += 1;
    if (outcome.offered) counts.offers += 1;
    if (application.status === "applied") counts.waiting += 1;
  }
  return counts;
}

export type VersionInfo = { title: string; tailored: boolean };
