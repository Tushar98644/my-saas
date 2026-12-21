// Writes the map page's own files (docs/third-party-notices.md):
//   public/board/world.json  every country, coarse, with a tint no neighbour has: the globe is drawn from it before the
//                            first map tile arrives. Natural Earth (public domain), as world-atlas's countries-50m.json
//   public/board/flags.svg   a flag per country code, each a <g id="de">. circle-flags (MIT), as @iconify-json's icons.json
//   bun scripts/assets/map-files.ts <countries-50m.json> <icons.json>
import { readFileSync, writeFileSync } from "node:fs";

type Point = [number, number];
type Ring = Point[];
interface Shape {
  type: "Polygon" | "MultiPolygon" | null;
  arcs: number[][] | number[][][];
  properties?: { name: string };
}
interface Topology {
  transform: { scale: Point; translate: Point };
  arcs: Point[][];
  objects: { countries: { geometries: Shape[] } };
}

const TINTS = 5;
// How far, in degrees, a simplified border may be from the real one.
const SLACK = 0.16;
// Names Natural Earth shortens, where the browser's own English name differs.
const CODES: Record<string, string> = {
  "Bosnia and Herz.": "BA",
  "Central African Rep.": "CF",
  China: "CN",
  Congo: "CG",
  "Côte d'Ivoire": "CI",
  Czechia: "CZ",
  "Dem. Rep. Congo": "CD",
  "Dominican Rep.": "DO",
  "Eq. Guinea": "GQ",
  Macedonia: "MK",
  Myanmar: "MM",
  Palestine: "PS",
  "S. Sudan": "SS",
  Serbia: "RS",
  "Solomon Is.": "SB",
  "Trinidad and Tobago": "TT",
  Turkey: "TR",
  "United States of America": "US",
  Vietnam: "VN",
  eSwatini: "SZ",
};

const area = (ring: Ring) =>
  Math.abs(
    ring.reduce((sum, [x, y], i) => {
      const [nx, ny] = ring[(i + 1) % ring.length]!;
      return sum + x * ny - nx * y;
    }, 0),
  ) / 2;

// The centre of gravity.
function middle(ring: Ring): Point {
  let [x, y, twice] = [0, 0, 0];
  ring.forEach(([ax, ay], i) => {
    const [bx, by] = ring[(i + 1) % ring.length]!;
    const cross = ax * by - bx * ay;
    x += (ax + bx) * cross;
    y += (ay + by) * cross;
    twice += cross;
  });
  return [+(x / (3 * twice)).toFixed(1), +(y / (3 * twice)).toFixed(1)];
}

// Ramer, Douglas and Peucker: fewer points, never further than SLACK from the line.
function simple(points: Ring): Ring {
  if (points.length < 3) return points;
  const [ax, ay] = points[0]!;
  const [bx, by] = points.at(-1)!;
  const long = Math.hypot(bx - ax, by - ay);
  let far = 0;
  let at = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i]!;
    const off = long
      ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / long
      : Math.hypot(x - ax, y - ay);
    if (off > far) [far, at] = [off, i];
  }
  if (far <= SLACK) return [points[0]!, points.at(-1)!];
  return [...simple(points.slice(0, at + 1)).slice(0, -1), ...simple(points.slice(at))];
}

// A ring over the date line goes on past 180 instead of jumping back across the world.
function whole(ring: Ring): Ring {
  let turn = 0;
  return ring.map(([x, y], i): Point => {
    const step = i ? x - ring[i - 1]![0] : 0;
    if (Math.abs(step) > 180) turn -= Math.sign(step) * 360;
    return [x + turn, y];
  });
}

// The part of a ring on one side of a meridian (Sutherland and Hodgman).
function side(ring: Ring, at: number, east: boolean): Ring {
  const inside = (p: Point) => (east ? p[0] >= at : p[0] <= at);
  const out: Ring = [];
  ring.forEach((p, i) => {
    const before = ring[(i + ring.length - 1) % ring.length]!;
    if (inside(p) !== inside(before)) {
      const share = (at - before[0]) / (p[0] - before[0]);
      out.push([at, before[1] + share * (p[1] - before[1])]);
    }
    if (inside(p)) out.push(p);
  });
  return out.length > 2 ? [...out, out[0]!] : [];
}

// A polygon in pieces that each stay between -180 and 180.
function within(polygon: Ring[]): Ring[][] {
  let outer = whole(polygon[0]!);
  // Antarctica goes round the pole: closed along the bottom of the map.
  if (Math.abs(outer.at(-1)![0] - outer[0]![0]) > 180)
    outer = [...outer, [outer.at(-1)![0], -90], [outer[0]![0], -90], outer[0]!];
  const xs = outer.map((p) => p[0]);
  if (Math.min(...xs) >= -180 && Math.max(...xs) <= 180) return [[outer, ...polygon.slice(1)]];
  return [-360, 0, 360].flatMap((shift) => {
    const cut = side(side(outer, -180 - shift, true), 180 - shift, false);
    return cut.length ? [[cut.map(([x, y]): Point => [x + shift, y])]] : [];
  });
}

const [worldFile, flagsFile] = process.argv.slice(2);
if (!worldFile || !flagsFile) throw new Error("Give countries-50m.json and icons.json.");
const world = JSON.parse(readFileSync(worldFile, "utf8")) as Topology;

// Borders are simplified once, as the two countries share them: no gaps between neighbours.
const { scale, translate } = world.transform;
const lines = world.arcs.map((arc) => {
  let x = 0;
  let y = 0;
  const points = arc.map(([dx, dy]): Point => {
    x += dx;
    y += dy;
    return [x * scale[0] + translate[0], y * scale[1] + translate[1]];
  });
  // An island's one closed line has no ends to hold on to: halve it.
  const [first, last] = [points[0]!, points.at(-1)!];
  if (first[0] !== last[0] || first[1] !== last[1]) return simple(points);
  const half = points.length >> 1;
  return [...simple(points.slice(0, half + 1)).slice(0, -1), ...simple(points.slice(half))];
});
const ringOf = (arcs: number[]): Ring =>
  arcs.flatMap((arc, i) => {
    const line = lines[arc < 0 ? ~arc : arc]!;
    return (arc < 0 ? [...line].reverse() : line).slice(i ? 1 : 0);
  });

const names = new Intl.DisplayNames("en", { type: "region" });
const byName = new Map<string, string>();
for (let a = 65; a <= 90; a++)
  for (let b = 65; b <= 90; b++) {
    const code = String.fromCharCode(a, b);
    // Old codes (East Germany's DD) answer with the new country's name: only today's count.
    if (Intl.getCanonicalLocales(`und-${code}`)[0] !== `und-${code}`) continue;
    const name = names.of(code);
    if (name && name !== code && !byName.has(name)) byName.set(name, code);
  }

const countries = world.objects.countries.geometries.map((shape) => {
  const polygons = (
    shape.type === "Polygon" ? [shape.arcs] : shape.type === "MultiPolygon" ? shape.arcs : []
  ) as number[][][];
  const name = shape.properties?.name ?? "";
  return {
    code: CODES[name] ?? byName.get(name) ?? byName.get(name.replace(" and ", " & ")) ?? "",
    arcs: new Set(polygons.flat(2).map((arc) => (arc < 0 ? ~arc : arc))),
    polygons: polygons
      .map((rings) => rings.map(ringOf).filter((r) => r.length > 3))
      .filter((rings) => rings.length),
  };
});

// The country with the most neighbours picks its tint first; each takes the least used one no neighbour has.
const used = new Array<number>(TINTS).fill(0);
const tint = new Map<number, number>();
const neighbours = countries.map(({ arcs }, i) =>
  countries.flatMap((other, j) =>
    j !== i && [...arcs].some((arc) => other.arcs.has(arc)) ? j : [],
  ),
);
for (const i of countries
  .map((_, at) => at)
  .sort((a, b) => neighbours[b]!.length - neighbours[a]!.length)) {
  const taken = new Set(neighbours[i]!.map((j) => tint.get(j)));
  const free = used.map((_, c) => c).filter((c) => !taken.has(c));
  const c = free.sort((a, b) => used[a]! - used[b]!)[0] ?? 0;
  tint.set(i, c);
  used[c]!++;
}

const features = countries.flatMap(({ code, polygons }, i) => {
  const largest = Math.max(...polygons.map((p) => area(p[0]!)), 0);
  const coordinates = polygons
    .flatMap(within)
    .filter((p) => area(p[0]!) > 0.15 || (largest <= 0.15 && area(p[0]!) >= largest * 0.5))
    .map((p) => p.map((r) => r.map(([x, y]): Point => [+x.toFixed(2), +y.toFixed(2)])));
  if (!coordinates.length) return [];
  // Where its name goes: the middle of its largest part, and how large that is, so larger countries are named first.
  const main = [...coordinates].sort((a, b) => area(b[0]!) - area(a[0]!))[0]![0]!;
  const [lon, lat] = middle(main);
  const size = +area(main).toFixed(1);
  const properties = { code, tint: tint.get(i)!, lon, lat, size };
  return [{ type: "Feature", properties, geometry: { type: "MultiPolygon", coordinates } }];
});
writeFileSync("public/board/world.json", JSON.stringify({ type: "FeatureCollection", features }));

const { icons } = JSON.parse(readFileSync(flagsFile, "utf8")) as {
  icons: Record<string, { body: string }>;
};
const flags = [...new Set(byName.values())].sort().flatMap((code) => {
  const id = code.toLowerCase();
  // The set's round mask goes: the page rounds the flag itself.
  const body = icons[id]?.body
    .replace(/<mask.*?<\/mask>/, "")
    .replace(/<g mask="url\(#[^)]*\)">/, `<g id="${id}">`);
  return body?.startsWith("<g id=") ? body : [];
});
writeFileSync(
  "public/board/flags.svg",
  `<svg xmlns="http://www.w3.org/2000/svg"><!-- circle-flags, MIT, (c) HatScripts --><defs>${flags.join("")}</defs></svg>`,
);
console.log(`${features.length} countries (tints ${used.join(" ")}), ${flags.length} flags`);
