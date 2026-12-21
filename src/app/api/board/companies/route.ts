import { boardSearch } from "@/features/board/lib/http";
import { boardCompanies } from "@/features/board/lib/companies";
import { parseCompaniesQuery } from "@/features/board/lib/query";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The board's companies: every company with open jobs, by name words and region, 24 a page. Cached like
// /api/board, and a query not in canonical form is sent to the one that is. A company's jobs are
// /api/board?company=<slug>.
export const GET = boardSearch({
  name: "board.companies",
  failed: "Couldn't load companies right now. Please try again.",
  parse: parseCompaniesQuery,
  read: boardCompanies,
  size: (answer) => answer.total,
});
