import { MINUTE_MS } from "@/lib/time";

// A retry after a reload gets the same answer instead of paying again.
export const REQUEST_ID_HEADER = "x-otto-request-id";
// Asks only for an answer already paid for, so picking a run up never starts one.
export const RESUME_HEADER = "x-otto-resume";
export const HUMAN_HEADER = "x-otto-human";
export const RESULT_TTL_MS = 10 * MINUTE_MS;

export type MeteredRun = { id: string; resume?: boolean };
