import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

// Our own small copies of the photos of the cities on the Map page (city-photos.json, from Wikimedia Commons): a square
// for lists and a wide one for the top of a city, 2 and 15 KB where Commons' own thumbnails weigh 7 and 35. Any other
// city's photo comes from Commons. Asks for the photos we don't have yet, one a minute; when
// Commons says that is too many it waits five, and twelve refusals in a row end it. What it got is kept: run it again.
//   bun scripts/assets/city-pictures.ts

const LIST = "src/data/places/city-photos.json";
const OUT = "public/board/cities";
const AGENT = { "User-Agent": "city-photos/1.0" };
const SITE = "https://data.ottosensei.com";
const only = process.argv.slice(2);

const pause = (seconds: number) => new Promise((done) => setTimeout(done, seconds * 1000));

type Photos = { source: string; columns: string; saved?: string; rows: string };
const photos = JSON.parse(readFileSync(LIST, "utf8")) as Photos;
const rows = new Map(photos.rows.split("\n").map((row) => [row.split("|")[0]!, row.split("|")]));

// The cities on the map today.
async function onMap(): Promise<string[]> {
  const { version } = (await (await fetch(`${SITE}/answers.json`)).json()) as { version: string };
  const res = await fetch(`${SITE}/v/${version}/answers/places/agng9c7u9n.json`);
  const { answers } = (await res.json()) as {
    answers: Record<string, { cities: { id: number }[] }>;
  };
  return answers["places?"]!.cities.map(({ id }) => String(id));
}

// The list says which cities have our own.
function save() {
  const saved = [...rows.keys()].filter((id) => existsSync(`${OUT}/${id}.avif`)).join(" ");
  writeFileSync(LIST, `${JSON.stringify({ ...photos, saved }, null, 2)}\n`);
}

mkdirSync(OUT, { recursive: true });
let refused = 0;
for (const id of only.length ? only : await onMap()) {
  const row = rows.get(id);
  if (!row || existsSync(`${OUT}/${id}.avif`)) continue;
  const [, file, folder, , , widest] = row as [string, string, string, string, string, string?];
  const name = encodeURIComponent(file);
  const width = widest === "500" ? 500 : 960;
  const from = `https://upload.wikimedia.org/wikipedia/commons/thumb/${folder[0]}/${folder}/${name}/${width}px-${name}`;
  const res = await fetch(from, { headers: AGENT });
  if (!res.ok) {
    console.log(`${id} ${file}: ${res.status}`);
    if (res.status === 429 && ++refused === 12) break;
    await pause(Math.max(300, Number(res.headers.get("retry-after")) || 0));
    continue;
  }
  refused = 0;
  const photo = sharp(Buffer.from(await res.arrayBuffer()));
  const wide = await photo.clone().resize(800, 450).avif({ quality: 38, effort: 9 }).toBuffer();
  const soft = await photo.clone().resize(400, 225).avif({ quality: 40, effort: 9 }).toBuffer();
  const small = await photo.clone().resize(144, 144).avif({ quality: 42, effort: 9 }).toBuffer();
  writeFileSync(`${OUT}/${id}.avif`, wide);
  writeFileSync(`${OUT}/${id}-soft.avif`, soft);
  writeFileSync(`${OUT}/${id}-small.avif`, small);
  console.log(id, file.slice(0, 40), wide.length, small.length);
  save();
  await pause(60);
}
save();
