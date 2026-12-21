import "server-only";
import data from "./city-photos.json";

// A photo of a city, by its GeoNames id: free-licence pictures on Wikimedia Commons (scripts/assets/city-photos.ts).
// Browsers load them from Commons, so they cost our own hosting nothing.
export type CityPhoto = {
  // For a list (250px wide) and for a cover (960px wide, or 500 for a small photo).
  small: string;
  large: string;
  // The photo's own page, its author and its licence: shown beside the large one.
  page: string;
  by: string;
  licence: string;
};

let byId: Map<number, string> | null = null;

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
  const [file, folder, by, licence, widest] = row.split("|") as [
    string,
    string,
    string,
    string,
    string?,
  ];
  const name = encodeURIComponent(file);
  // Commons makes its thumbnails at a few set widths; 250, 500 and 960 are three of them.
  const thumb = (width: number) =>
    `https://upload.wikimedia.org/wikipedia/commons/thumb/${folder[0]}/${folder}/${name}/${width}px-${name}`;
  return {
    small: thumb(250),
    large: thumb(widest === "500" ? 500 : 960),
    page: `https://commons.wikimedia.org/wiki/File:${name}`,
    by,
    licence,
  };
}
