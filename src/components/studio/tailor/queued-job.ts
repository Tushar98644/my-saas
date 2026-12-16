import { readJsonItem } from "@/lib/browser-storage";

// Where a job handed to Tailor waits for it (session.ts queueJobForTailor), kept apart from session.ts so the
// upload step can check it without loading Tailor's code.
export const QUEUE_KEY = "otto-tailor-queued-v1";

// A job is waiting, such as a company page's "Tailor my resume" (/studio?job=) opened before any resume was saved:
// the resume just added goes straight to Tailor for it.
export function jobWaiting(): boolean {
  return readJsonItem(QUEUE_KEY, "session") !== null;
}
