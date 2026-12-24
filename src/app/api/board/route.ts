import { boardSearch } from "@/features/board/lib/http";
import { memberPage } from "@/features/board/lib/member-pages";
import { doorOf } from "@/features/board/lib/page-door";
import { parseBoardQuery } from "@/features/board/lib/query";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Later pages need an account or Pro: a script could copy the list. Never apply links or ids.
export const GET = boardSearch({
  name: "board.search",
  failed: "Couldn't load jobs right now. Please try again.",
  parse: parseBoardQuery,
  ready: memberPage,
  read: async (db, query) => (await import("@/features/board/lib/board")).boardPage(db, query),
  size: (answer) => answer.total,
  door: (query) => doorOf(query.page),
  jobSearch: ({ company }) => !company,
});
