import { boardSearch } from "@/features/board/lib/http";
import { boardPlaces } from "@/features/board/lib/places";
import { parsePlacesQuery } from "@/features/board/lib/query";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The Map page's cities and countries, for one search and its filters. Cached like /api/board, and a query not in
// canonical form is sent to the one that is.
export const GET = boardSearch({
  name: "board.places",
  failed: "Couldn't load the map right now. Please try again.",
  parse: parsePlacesQuery,
  read: boardPlaces,
  size: (answer) => answer.total,
});
