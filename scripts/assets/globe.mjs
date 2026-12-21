// The Map page's first globe (src/features/board/components/map/globe.tsx) from public/board/world.json: only the
// countries seen from where it opens, to a third of a degree (3 pixels), 11 KB where the whole world weighs 59.
//   node scripts/assets/globe.mjs
import { readFile, writeFile } from "node:fs/promises";

// HOME in src/features/board/components/map/map-files.ts.
const HOME = { lon: -42, lat: 40 };
const RAD = Math.PI / 180;
const facing = ([lon, lat]) =>
  Math.sin(HOME.lat * RAD) * Math.sin(lat * RAD) +
  Math.cos(HOME.lat * RAD) * Math.cos(lat * RAD) * Math.cos((lon - HOME.lon) * RAD);

// The points a line through the others would miss by more than SLACK degrees (Douglas and Peucker).
const SLACK = 0.3;
function needed(line) {
  const [[ax, ay], [bx, by]] = [line[0], line.at(-1)];
  const length = Math.hypot(bx - ax, by - ay);
  let [far, at] = [0, 0];
  line.forEach(([x, y], i) => {
    const off = length
      ? Math.abs((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / length
      : Math.hypot(x - ax, y - ay);
    if (off > far) [far, at] = [off, i];
  });
  if (far <= SLACK) return [line[0], line.at(-1)];
  return [...needed(line.slice(0, at + 1)).slice(0, -1), ...needed(line.slice(at))];
}

// A ring as steps from the point before, in tenths of a degree.
function steps(ring) {
  let [x, y] = [0, 0];
  return ring.flatMap(([lon, lat]) => {
    const [toX, toY] = [Math.round(lon * 10), Math.round(lat * 10)];
    const step = [toX - x, toY - y];
    [x, y] = [toX, toY];
    return step[0] || step[1] ? step : [];
  });
}

const world = JSON.parse(await readFile("public/board/world.json", "utf8"));
const countries = world.features.flatMap(({ properties, geometry }) => {
  const rings = geometry.coordinates.flat().filter((ring) => ring.some((at) => facing(at) > 0.25));
  const { code, tint, lon, lat, size } = properties;
  return rings.length
    ? [[code, tint, lon, lat, size, rings.map((ring) => steps(needed(ring)).join(" ")).join("|")]]
    : [];
});
await writeFile("public/board/globe.json", `${JSON.stringify(countries)}\n`);
console.log(`${countries.length} countries`);
