import { boardSearch } from "@/features/board/lib/http";
import { boardSuggest } from "@/features/board/lib/suggest";
import { parseSuggestQuery } from "@/features/board/lib/query";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = boardSearch({
  name: "board.suggest",
  failed: "Couldn't load suggestions right now. Please try again.",
  parse: parseSuggestQuery,
  read: boardSuggest,
  size: (answer) => answer.items.length,
});
