import { boardSearch } from "@/features/board/lib/http";
import { boardSuggest } from "@/features/board/lib/suggest";
import { parseSuggestQuery } from "@/features/board/lib/query";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// What the board's search boxes offer while typing (features/board/lib/suggest.ts): roles and companies, or places, with the
// number of jobs each search gives. The same for everyone and cached like /api/board; a query not in canonical form
// is sent to the one that is.
export const GET = boardSearch({
  name: "board.suggest",
  failed: "Couldn't load suggestions right now. Please try again.",
  parse: parseSuggestQuery,
  read: boardSuggest,
  size: (answer) => answer.items.length,
});
