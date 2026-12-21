"use client";

import { skipToken, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { WorkProfile } from "@/features/eligibility/lib/profile";
import type { JobMatchesRequestBody } from "@/features/jobs/lib/feed/types";
import { useAppQueryClient } from "@/lib/queries/client";
import { queryKeys } from "@/lib/queries/keys";

// Below this many matches the page asks how many the same search finds anywhere.
export const WIDER_BELOW = 200;
const WIDER_STALE_MS = 10 * 60_000;

// Offered when anywhere has at least twice as many, and 20 more.
export const widerWorthIt = (here: number, anywhere: number) =>
  anywhere >= Math.max(here * 2, here + 20);

// The list's own request with the place set to anywhere, read for its count; sent as a prefetch so no job is logged as shown.
export function useWiderCount(
  userId: string | null,
  body: JobMatchesRequestBody | null,
  workProfile: WorkProfile | null,
  ask: boolean,
): number | null {
  const client = useAppQueryClient();
  const wider =
    ask && body?.lookingFor && body.lookingFor.place !== "anywhere"
      ? {
          ...body,
          view: "matches" as const,
          page: 1,
          lookingFor: { ...body.lookingFor, place: "anywhere" as const },
        }
      : null;
  const query = useQuery(
    {
      queryKey: queryKeys.jobsAnywhere(userId ?? "", wider, workProfile),
      queryFn:
        wider && userId
          ? () => api.jobMatches(wider, { prefetch: true }).then((res) => res.matching)
          : skipToken,
      staleTime: WIDER_STALE_MS,
    },
    client,
  );
  return wider ? (query.data ?? null) : null;
}
