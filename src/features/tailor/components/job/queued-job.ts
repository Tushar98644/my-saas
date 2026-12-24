import { readJsonItem } from "@/lib/browser-storage";

export const QUEUE_KEY = "otto-tailor-queued-v1";

// A resume added while a job waits goes straight to Tailor for it.
export function jobWaiting(): boolean {
  return readJsonItem(QUEUE_KEY, "session") !== null;
}
