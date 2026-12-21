// What a light page is being printed for. The site's route handler gives it (./route.ts): the bundle that prints pages
// (generated/light) has no database of its own.
import { AsyncLocalStorage } from "node:async_hooks";
import type * as firstReads from "@/features/board/lib/first-jobs";
import type { loadStartupFacets } from "@/features/jobs/lib/companies/public-pages-load";

export type Host = Partial<typeof firstReads & { loadStartupFacets: typeof loadStartupFacets }>;
export type Printing = { params: Record<string, string>; path: string; host: Host };

export const printing = new AsyncLocalStorage<Printing>();

export function now(): Printing {
  const page = printing.getStore();
  if (!page) throw new Error("light pages: nothing is being printed");
  return page;
}
