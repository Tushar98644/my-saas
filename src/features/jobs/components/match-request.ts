import { isProfileStarted, type WorkProfile } from "@/features/eligibility/lib/profile";
import { deviceTimeZone as thisDevice } from "@/features/eligibility/lib/profile";
import { lookingForOf } from "@/features/jobs/lib/match/looking-for";
import { matchProfileOf } from "@/features/jobs/lib/match/profile";
import type {
  JobFilters,
  JobMatchesRequestBody,
  LookingForChoice,
} from "@/features/jobs/lib/types";
import type { Resume } from "@/features/resume/lib/schema";
import { DAY_MS } from "@/lib/time";
import { memoryFilters, NO_MEMORY, type FilterMemory, type Point } from "./filter-memory";

// What a page asks for its matches. No "use client": POST /api/start asks the same for a browser that never has, and its
// answer is used only when the two are the same to the letter.

export function matchesBody(
  request: Omit<JobMatchesRequestBody, "deviceTimeZone" | "view">,
  deviceTimeZone = thisDevice(),
): JobMatchesRequestBody {
  return { ...request, view: "matches", deviceTimeZone };
}

export function pageFilters(
  memory: FilterMemory,
  work: WorkProfile | null,
  point: Point | null = null,
): JobFilters {
  return memoryFilters(memory, {
    remote: work?.remoteOnly === true,
    profileReady: work !== null && isProfileStarted(work),
    point,
  });
}

export function openingMatchesRequest(
  resume: Resume | null,
  work: { profile: WorkProfile; lookingFor: LookingForChoice },
  now: number,
  memory: FilterMemory = NO_MEMORY,
  timeZone?: string,
): JobMatchesRequestBody | null {
  if (!resume) return null;
  const profile = matchProfileOf(resume, Math.floor(now / DAY_MS) * DAY_MS);
  return matchesBody(
    {
      profile,
      filters: pageFilters(memory, work.profile),
      page: 1,
      lookingFor: lookingForOf(profile, work.profile, work.lookingFor),
    },
    timeZone,
  );
}
