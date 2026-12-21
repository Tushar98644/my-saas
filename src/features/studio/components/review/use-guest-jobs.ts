"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import type { GuestJobsRequestBody, GuestJobsResponse } from "@/lib/api/types";
import { track } from "@/lib/analytics/client";
import { deviceTimeZone } from "@/features/eligibility/lib/profile";
import type { Resume } from "@/features/resume/lib/schema";
import { DAY_MS } from "@/lib/time";

export type GuestJobsData = Omit<GuestJobsResponse, "ok"> & { at: number };

export type GuestJobsState =
  | { status: "loading" }
  | { status: "ready"; data: GuestJobsData }
  // Nothing to match on (no title, no skills), or the request failed: the plain save card shows.
  | { status: "none" };

// One answer per set of signals for the page's life, so moving between steps never asks again.
const answers = new Map<string, Promise<GuestJobsData>>();
const shown = new Set<string>();

// Only skills, titles, years and a country leave the browser (matchProfileOf, guessCountry); the skills list loads here.
export async function guestJobsBody(
  resume: Resume,
  now: number,
): Promise<GuestJobsRequestBody | null> {
  const [{ matchProfileOf }, { guessCountry }] = await Promise.all([
    import("@/features/jobs/lib/feed/profile"),
    import("@/features/onboarding/lib/guess"),
  ]);
  const profile = matchProfileOf(resume, Math.floor(now / DAY_MS) * DAY_MS);
  if (profile.titles.length === 0 && profile.skills.length === 0) return null;
  const timeZone = deviceTimeZone();
  const country = guessCountry({ locations: [resume.basics.location], timeZone });
  return {
    profile,
    place: country ? `c:${country.code}` : "anywhere",
    deviceTimeZone: timeZone,
  };
}

function answerFor(body: GuestJobsRequestBody): { key: string; answer: Promise<GuestJobsData> } {
  const key = JSON.stringify(body);
  let answer = answers.get(key);
  if (!answer) {
    answer = api.guestJobs(body).then(({ jobs, matching, widened }) => ({
      jobs,
      matching,
      widened,
      at: Date.now(),
    }));
    // A failed ask may be tried again on the next visit to the step.
    answer.catch(() => answers.delete(key));
    answers.set(key, answer);
  }
  return { key, answer };
}

export function useGuestJobs(resume: Resume | null, enabled: boolean): GuestJobsState {
  const [state, setState] = useState<{ id: string | null; value: GuestJobsState }>({
    id: null,
    value: { status: "loading" },
  });
  const ask = enabled && resume ? resume : null;

  useEffect(() => {
    if (!ask) return;
    let live = true;
    const settle = (value: GuestJobsState) => {
      if (live) setState({ id: ask.id, value });
    };
    void (async () => {
      try {
        const body = await guestJobsBody(ask, Date.now());
        if (!body) return settle({ status: "none" });
        const { key, answer } = answerFor(body);
        const data = await answer;
        if (!shown.has(key)) {
          shown.add(key);
          track("guest_jobs_shown", { count: data.jobs.length });
        }
        settle({ status: "ready", data });
      } catch {
        settle({ status: "none" });
      }
    })();
    return () => {
      live = false;
    };
  }, [ask]);

  return ask && state.id === ask.id ? state.value : { status: "loading" };
}
