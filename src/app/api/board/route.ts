import { boardSearch } from "@/features/board/lib/http";
import { memberPage } from "@/features/board/lib/member-pages";
import { doorOf } from "@/features/board/lib/page-door";
import { parseBoardQuery } from "@/features/board/lib/query";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The public job board: anyone may search and filter every open job, with live facet counts, and see the first page.
// The next ones need a free account and the rest Pro (page-door.ts), refused here too: a script could copy the list page
// by page. The first page is the same for
// everyone, so the CDN keeps each query until the next run; a query not in canonical form is sent to the one that is, so
// equal queries share one entry. No apply links or board ids, and of a post its first lines alone
// (src/features/jobs/lib/match/paywall.ts).
export const GET = boardSearch({
  name: "board.search",
  failed: "Couldn't load jobs right now. Please try again.",
  parse: parseBoardQuery,
  ready: memberPage,
  // Loaded only when no answer is ready.
  read: async (db, query) => (await import("@/features/board/lib/board")).boardPage(db, query),
  size: (answer) => answer.total,
  door: (query) => doorOf(query.page),
  // Opening a company's page is no search of the visitor's.
  jobSearch: ({ company }) => !company,
});
