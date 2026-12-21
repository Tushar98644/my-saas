import { boardSearch } from "@/features/board/lib/http";
import { salariesPage } from "@/features/board/lib/salaries";
import { parseSalariesQuery } from "@/features/board/lib/query";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// What the board's open jobs pay (src/features/board/lib/salaries.ts): counts and medians in one currency, the same answer
// for everyone, kept by the CDN like /api/board; a query not in canonical form is sent to the one that is. Never a
// job, an apply link, a post or a source.
export const GET = boardSearch({
  name: "board.salaries",
  failed: "Couldn't load salaries right now. Please try again.",
  parse: parseSalariesQuery,
  read: salariesPage,
  size: (answer) => answer.n,
});
