"use client";

import { readJsonItem, writeJsonItem } from "@/lib/browser-storage";
import { ASKS_KEY } from "@/lib/queries/keys";
import type { JobMatchesRequestBody } from "@/features/jobs/lib/types";

// The opening question of the two pages that show matches, as this browser last asked it: POST /api/start takes it along
// (dashboard/components/ask-start.ts) and brings the matches with the page's other answers.
export type AskingPage = "dashboard" | "jobs";

export function rememberAsk(page: AskingPage, body: JobMatchesRequestBody): void {
  const near = body.filters?.near;
  // The person's own location is never stored.
  if (body.view !== "matches" || body.page !== 1 || (near && !near.city)) return;
  const asks = readJsonItem(ASKS_KEY) as Partial<Record<AskingPage, unknown>> | null;
  if (JSON.stringify(asks?.[page]) !== JSON.stringify(body))
    writeJsonItem(ASKS_KEY, { ...asks, [page]: body });
}
