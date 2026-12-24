import "server-only";
import data from "@/data/places/city-photos.json";

export type CityPhoto = {
  // 250px wide on Commons, or our own copy without its ending: photoAt makes the address.
  small: string;
  // Shown beside the photo, as its licence asks.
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
