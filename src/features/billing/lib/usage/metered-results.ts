import { createHash } from "node:crypto";
import type { Feature } from "@/config/plans";
import { REQUEST_ID_HEADER, RESUME_HEADER } from "@/lib/api/request-id";
import {
  RUN_MS,
  takeCall,
  undoCall,
  type Payer,
  type RefusedUnit,
  type StoredRun,
  type TakenUnit,
} from "./call";

const POLL_MS = 1_500;
// About 48 s of waiting, inside the 60 s a metered route may run.
const POLLS = 32;

const REQUEST_ID = /^[A-Za-z0-9_-]{16,100}$/;

export type RunClaim =
  | { kind: "run"; unit: TakenUnit | RefusedUnit }
  // `waited`: another run finished it meanwhile, so counts read before are out of date.
  | { kind: "done"; result: unknown; demo: boolean; waited: boolean }
  | { kind: "busy" }
  | { kind: "missing" };

type ClaimOptions = {
  key: string | null;
  resume?: boolean;
  pass?: string;
  pollMs?: number;
  polls?: number;
};

export function readRequestId(req: Request): string | null {
  const id = req.headers.get(REQUEST_ID_HEADER);
  return id && REQUEST_ID.test(id) ? id : null;
}

export function isResume(req: Request): boolean {
  return req.headers.get(RESUME_HEADER) === "1";
}

// The input is part of the key, so reusing an id for another request runs that request instead.
export function requestKey(feature: Feature, requestId: string, input: unknown): string {
  return createHash("sha256")
    .update(`${feature}\u0000${requestId}\u0000${JSON.stringify(input)}`)
    .digest("base64url");
}

// Takes the run and what pays for it. Waits for one already in progress under the same key, so a retry never pays
// twice; a resume never takes the slot.
export async function claimRun(
  payer: Payer,
  feature: Feature,
  { key, resume = false, pass, pollMs = POLL_MS, polls = POLLS }: ClaimOptions,
): Promise<RunClaim> {
  if (key === null) {
    if (resume) return { kind: "missing" };
    const taken = await takeCall(payer, feature, { pass });
    // Only a call with a key can find another run.
    if (!taken.claimed) throw new Error("claimRun: no key, no other run");
    return { kind: "run", unit: taken.unit };
  }
  for (let attempt = 0; attempt <= polls; attempt++) {
    const at = payer.now + attempt * pollMs;
    const taken = await takeCall(payer, feature, { run: { key, at, resume }, pass });
    if (taken.claimed) {
      if (!taken.unit.allowed) await undoCall(payer, feature, { tokens: 0, runKey: key });
      return { kind: "run", unit: taken.unit };
    }
    const { stored, unit } = taken;
    if (stored?.result != null)
      return { kind: "done", result: stored.result, demo: stored.demo, waited: attempt > 0 };
    if (resume && died(stored, at)) return { kind: "missing" };
    if (!stored && unit) return { kind: "run", unit };
    if (stored && attempt < polls) await sleep(pollMs);
  }
  return { kind: "busy" };
}

const died = (stored: StoredRun | null, at: number) =>
  !stored || (stored.startedAt ?? 0) <= at - RUN_MS;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
