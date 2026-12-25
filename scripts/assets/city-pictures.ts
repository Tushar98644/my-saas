import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { readyJson } from "@/features/board/components/data/ask";

// Commons limits downloads: one photo a minute, and twelve refusals in a row end the run.

const LIST = "src/data/places/city-photos.json";
const OUT = "public/board/cities";
const AGENT = { "User-Agent": "city-photos/1.0" };
const only = process.argv.slice(2);

const pause = (seconds: number) => new Promise((done) => setTimeout(done, seconds * 1000));

type Photos = { source: string; columns: string; saved?: string; rows: string };
const photos = JSON.parse(readFileSync(LIST, "utf8")) as Photos;
const rows = new Map(photos.rows.split("\n").map((row) => [row.split("|")[0]!, row.split("|")]));

// The site's own reader: it knows both layouts of a run's answers.
async function onMap(): Promise<string[]> {
  type Places = { answers: Record<string, { cities: { id: number }[] }> };
  const read = await readyJson<Places>("places/agng9c7u9n.json");
  if (!read) throw new Error("The newest run's answer for the map could not be read.");
  return read.answers["places?"]!.cities.map(({ id }) => String(id));
}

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
