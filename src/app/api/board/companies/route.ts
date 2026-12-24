import { boardSearch } from "@/features/board/lib/http";
import { boardCompanies } from "@/features/board/lib/companies";
import { doorOf } from "@/features/board/lib/page-door";
import { parseCompaniesQuery } from "@/features/board/lib/query";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Later pages need an account or Pro, as a script could copy the list page by page.
export const GET = boardSearch({
  name: "board.companies",
  failed: "Couldn't load companies right now. Please try again.",
  parse: parseCompaniesQuery,
  read: boardCompanies,
  size: (answer) => answer.total,
  door: (query) => doorOf(query.page),
});
