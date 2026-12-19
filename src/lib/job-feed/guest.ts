import type { Db } from "@/db/client";
import type { ContentLang } from "@/lib/i18n/languages";
import { lookingForOf } from "./looking-for";
import type { MatchCopy } from "./match";
import { readStoredCounts } from "./match-index";
import { rankJobs } from "./rank";
import {
  DEFAULT_FILTERS,
  type GuestJob,
  type GuestJobsResponse,
  type MatchedJob,
  type MatchProfile,
  type PlaceChoice,
} from "./types";

// What a signed-out visitor sees right after the upload: the top few of Free's own ranking.
export const GUEST_JOBS_SHOWN = 5;
// One upload asks once (the studio keeps the answer for the page's life); a few more cover edits and re-uploads.
export const GUEST_JOBS_LIMITS = { perDevicePerHour: 12, perIpPerHour: 60 } as const;

export type GuestJobsRequest = {
  profile: MatchProfile;
  place: PlaceChoice;
  deviceTimeZone: string;
  now: number;
  langs: readonly ContentLang[] | null;
  copy: MatchCopy;
};

export function guestJob(job: MatchedJob): GuestJob {
  const { found, missing, label, reason } = job.match;
  return {
    id: job.id,
    company: job.company,
    title: job.title,
    location: job.location,
    remote: job.remote,
    postedAt: job.postedAt,
    url: job.url,
    label,
    found: found.length,
    asked: found.length + missing.length,
    reason,
  };
}

// Free's ranking with no account: nothing is cached, logged or kept. One more read, from anywhere,
// only when nothing matched in the visitor's country.
export async function guestJobs(
  db: Db,
  request: GuestJobsRequest,
): Promise<Omit<GuestJobsResponse, "ok">> {
  const counts = await readStoredCounts(db);
  const rank = (place: PlaceChoice) =>
    rankJobs(db, {
      userId: null,
      view: "matches",
      profile: request.profile,
      filters: DEFAULT_FILTERS,
      page: 1,
      workProfile: null,
      lookingFor: lookingForOf(request.profile, null, {
        role: null,
        level: null,
        place,
        remote: false,
      }),
      deviceTimeZone: request.deviceTimeZone,
      now: request.now,
      free: true,
      counts,
      langs: request.langs,
      copy: request.copy,
    });
  let ranked = await rank(request.place);
  let widened = false;
  if (ranked.jobs.length === 0 && request.place !== "anywhere") {
    ranked = await rank("anywhere");
    widened = ranked.jobs.length > 0;
  }
  const jobs = ranked.jobs.slice(0, GUEST_JOBS_SHOWN).map(guestJob);
  return { jobs, matching: Math.max(ranked.matching, jobs.length), widened };
}
