import { boardSearch } from "@/features/board/lib/http";
import { boardPlaces } from "@/features/board/lib/places";
import { parsePlacesQuery } from "@/features/board/lib/query";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = boardSearch({
  name: "board.places",
  failed: "Couldn't load the map right now. Please try again.",
  parse: parsePlacesQuery,
  read: boardPlaces,
  size: (answer) => answer.total,
});
