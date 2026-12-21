import { boardSearch } from "@/features/board/lib/http";
import { boardPage } from "@/features/board/lib/board";
import { parseBoardQuery } from "@/features/board/lib/query";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The public job board: anyone may search and filter every open job, with live facet counts. The same answer for
// everyone, so the CDN keeps each query for 15 minutes; a query not in canonical form is sent to the one that is,
// so equal queries share one entry. No apply links, board ids or post text (src/features/jobs/lib/feed/paywall.ts).
export const GET = boardSearch({
  name: "board.search",
  failed: "Couldn't load jobs right now. Please try again.",
  parse: parseBoardQuery,
  read: boardPage,
  size: (answer) => answer.total,
});
