import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

// One photo per city for the Map page, matched by GeoNames id (never by name), from Wikidata's picture of the city.
// Only free licences, with the photographer and licence kept, as the licences ask. The browser loads the pictures
// from Wikimedia Commons; this file holds only their names.
//   bun scripts/assets/city-photos.ts [how many of the largest cities] [file with more GeoNames ids]

const AGENT = { "User-Agent": "city-photos/1.0" };
const OUT = "src/data/places/city-photos.json";
const [largest = "1500", more] = process.argv.slice(2);
// Pictures of something other than the place, from space, and collages (unreadable at the size of a list).
const NOT_A_VIEW =
  /montage|collage|mosaic|compil|(^|[_ -])(flag|seal|coat|map|karte|plan|iss\d*)([_ .-]|$)|wappen|escudo|blason|logo|locat|satellit|landsat|sentinel|nasa|^iss\d|planet_(labs|imagery)|-_planet_|from_space|_(oli|tmo)_|^oslo_22|_360|\.svg|\.tif|\.gif/i;
const FROM_SPACE = /nasa|landsat|space agency|planet labs|astronaut/i;
const FREE = /^(cc0|cc[ -]by|public domain|pd|attribution|fal|no restrictions)/i;

// Cities whose own picture is a collage: one of Commons' quality-rated photos of each, chosen by eye. A search by name
// alone gave other places' photos, so add to these only after looking.
const PICKED: Record<string, string> = {
  "1880252": "Singapore_(SG),_The_Float_@_Marina_Bay_--_2019_--_4460.jpg",
  "3117735": "View_of_Madrid_and_Río_Manzanares_from_Téleferico_20111029_1.jpg",
  "3451190": "Rio_de_Janeiro_skyline_and_Sugarloaf_Mountain_at_sunset,_Brazil_3.jpg",
  "3448439": "Igreja_de_Nossa_Senhora_do_Rosário_dos_Homens_Pretos,_São_Paulo.jpg",
  "2825297": "Stuttgart_Altes_Schloss_Stiftskirche.JPG",
  "2861650": "View_of_Nuremberg_from_the_Nuremberg_Castle._Germany.jpg",
  "2928810": "Luftaufnahme_Innenstadt_Essen_Blickrichtung_West_2014.jpg",
  "6094817": "Centre_Block,_Ottawa,_Southeast_view_20170422_1.jpg",
  "4174757": "Tampa_Florida_November_2013-3g.jpg",
  "3128760": "Blick_vom_Palau_Nacional_Barcelona_2013.jpg",
  "2867543": "Münster,_Prinzipalmarkt_--_2016_--_2438-42-45.jpg",
  "2844588": "Panorama_Stadthafen_Rostock_Museumshafen_HBP_2011-07-04.jpg",
  "2885679": "Bodensee_in_Konstanz_02.jpg",
};

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
// Asked to slow down: wait as long as the site says (a minute when it doesn't), three times at most, then stop.
async function json<T>(url: string, tries = 3): Promise<T> {
  const res = await fetch(url, { headers: { ...AGENT, Accept: "application/json" } });
  if (res.status === 429 && tries > 0) {
    const wait = Math.max(5, Number(res.headers.get("retry-after")) || 60);
    console.log(`${new URL(url).host} asks to wait ${wait}s`);
    if (wait > 600) throw new Error("Asked to wait more than 10 minutes: run it again later.");
    await pause(wait * 1000);
    return json<T>(url, tries - 1);
  }
  if (!res.ok) throw new Error(`${res.status} ${new URL(url).host}`);
  return (await res.json()) as T;
}

const rows = (
  JSON.parse(readFileSync("src/data/places/cities.json", "utf8")) as { rows: string }
).rows.split("\n");
// The cities asked for by id come first.
const ids = new Set<string>(Object.keys(PICKED));
if (more)
  for (const id of readFileSync(more, "utf8").split(/\s+/)) if (/^\d+$/.test(id)) ids.add(id);
for (const row of rows.slice(0, Number(largest))) ids.add(row.split("|")[0]!);

type Sparql = { results: { bindings: { g: { value: string }; img: { value: string } }[] } };
const files = new Map<string, string[]>(Object.entries(PICKED).map(([id, file]) => [id, [file]]));
// Photos found before stay; only the other cities are asked about.
const had = new Map(
  (existsSync(OUT) ? (JSON.parse(readFileSync(OUT, "utf8")) as { rows: string }).rows : "")
    .split("\n")
    .filter(Boolean)
    .map((row) => [row.split("|")[0]!, row]),
);
const all = [...ids].filter((id) => !had.has(id));
for (let at = 0; at < all.length; at += 250) {
  const values = all
    .slice(at, at + 250)
    .map((id) => `"${id}"`)
    .join(" ");
  // Its picture, else a view from the air, a panorama or one by night.
  const query = `SELECT ?g ?img WHERE { VALUES ?g { ${values} } ?c wdt:P1566 ?g; wdt:P18|wdt:P8592|wdt:P4291|wdt:P3451 ?img. }`;
  const { results } = await json<Sparql>(
    `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`,
  );
  for (const { g, img } of results.bindings) {
    const file = decodeURIComponent(img.value.split("/Special:FilePath/")[1] ?? "").replace(
      / /g,
      "_",
    );
    if (file && !NOT_A_VIEW.test(file)) files.set(g.value, [...(files.get(g.value) ?? []), file]);
  }
  await pause(2000);
}
console.log(`${files.size} of ${ids.size} cities have a picture that looks like a view`);

type Meta = { value?: string };
type Info = { width: number; height: number; mime: string; extmetadata?: Record<string, Meta> };
type Pages = {
  query?: {
    normalized?: { from: string; to: string }[];
    pages?: Record<string, { title: string; imageinfo?: Info[] }>;
  };
};
const info = new Map<string, Info>();
const names = [...new Set([...files.values()].flat())];
for (let at = 0; at < names.length; at += 50) {
  const titles = names
    .slice(at, at + 50)
    .map((name) => `File:${name}`)
    .join("|");
  const { query } = await json<Pages>(
    `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=size|mime|extmetadata&iiextmetadatafilter=Artist|LicenseShortName&titles=${encodeURIComponent(titles)}`,
  );
  for (const page of Object.values(query?.pages ?? {}))
    if (page.imageinfo?.[0])
      info.set(page.title.replace(/^File:/, "").replace(/ /g, "_"), page.imageinfo[0]);
  await pause(5000);
}

const plain = (html = "") =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .replace(/[|\s]+/g, " ")
    .trim();
// A row for a photo that fits, or why it doesn't.
function rowOf(id: string, file: string, it: Info | undefined): { row: string } | { bad: string } {
  if (!it) return { bad: "not on Commons" };
  const licence = plain(it.extmetadata?.LicenseShortName?.value);
  const ratio = it.width / it.height;
  if (!/^image\/(jpeg|png)$/.test(it.mime)) return { bad: it.mime };
  if (it.width < 600) return { bad: "small" };
  if (ratio < 1 || ratio > 4.5) return { bad: "wrong shape" };
  if (!FREE.test(licence) || file.includes("|")) return { bad: `licence ${licence}` };
  const by = plain(it.extmetadata?.Artist?.value).slice(0, 60) || "Unknown author";
  if (FROM_SPACE.test(by)) return { bad: "from space" };
  const folder = createHash("md5").update(file).digest("hex").slice(0, 2);
  // The widest of Commons' set thumbnail widths we use that this photo is larger than.
  return { row: [id, file, folder, by, licence, it.width > 960 ? 960 : 500].join("|") };
}

const out = [...had.values()];
const why = new Map<string, number>();
const skip = (reason: string) => why.set(reason, (why.get(reason) ?? 0) + 1);
for (const id of all) {
  let row = "";
  for (const file of files.get(id) ?? []) {
    const found = rowOf(id, file, info.get(file));
    if ("row" in found) {
      row = found.row;
      break;
    }
    skip(found.bad);
  }
  if (row) out.push(row);
}

writeFileSync(
  OUT,
  `${JSON.stringify({ source: "Wikidata (CC0) and Wikimedia Commons; each photo under its own licence", columns: "geonames id|file|folder|author|licence|widest thumbnail", rows: out.join("\n") })}\n`,
);
console.log(`${out.length} photos written to ${OUT}`, Object.fromEntries(why));
