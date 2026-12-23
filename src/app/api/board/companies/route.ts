import { boardSearch } from "@/features/board/lib/http";
import { boardCompanies } from "@/features/board/lib/companies";
import { doorOf } from "@/features/board/lib/page-door";
import { parseCompaniesQuery } from "@/features/board/lib/query";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The board's companies: every company with open jobs, by name words and region, 24 a page. The first page is
// for everyone, the next ones need a free account and the rest Pro (page-door.ts), as a script could copy the list page by
// page. Cached like /api/board, and a query not in canonical form is sent to the one that is. A company's jobs are
// /api/board?company=<slug>.
export const GET = boardSearch({
  name: "board.companies",
  failed: "Couldn't load companies right now. Please try again.",
  parse: parseCompaniesQuery,
  read: boardCompanies,
  size: (answer) => answer.total,
  door: (query) => doorOf(query.page),
});
