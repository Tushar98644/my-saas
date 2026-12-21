import "server-only";
import data from "@/data/places/city-photos.json";

// A photo of a city, by its GeoNames id: free-licence pictures on Wikimedia Commons (scripts/assets/city-photos.ts), from
// our own small copy where there is one (scripts/assets/city-pictures.ts), else from Commons.
export type CityPhoto = {
  // On Commons 250px wide, or our own copy without its ending; photoAt (board/components/map/map-files.ts) makes the
  // address of the size wanted.
  small: string;
  // The photo's own page, its author and its licence: shown beside it on the city's page.
  page: string;
  by: string;
  licence: string;
};

let byId: Map<number, string> | null = null;
const saved = new Set(data.saved.split(" "));

export function cityPhoto(id: number): CityPhoto | null {
  byId ??= new Map(
    data.rows
      .split("\n")
      .filter(Boolean)
      .map((row) => {
        const at = row.indexOf("|");
        return [Number(row.slice(0, at)), row.slice(at + 1)];
      }),
  );
  const row = byId.get(id);
  if (!row) return null;
  const [file, folder, by, licence] = row.split("|") as [string, string, string, string];
  const name = encodeURIComponent(file);
  return {
    small: saved.has(String(id))
      ? `/board/cities/${id}`
      : `https://upload.wikimedia.org/wikipedia/commons/thumb/${folder[0]}/${folder}/${name}/250px-${name}`,
    page: `https://commons.wikimedia.org/wiki/File:${name}`,
    by,
    licence,
  };
}
