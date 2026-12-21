// The startup jobs page: a short street of small shops, where young companies start. node scripts/assets/drawings/startups.mjs [out.webp]
import { C, cab, otto, tree, walkup } from "./buildings.mjs";
import { Pen } from "./pen.mjs";
import { street } from "./street.mjs";

const pen = new Pen({ width: 1500, height: 1150, origin: [750, 560], seed: 23 });
street(pen, { from: 210, long: 250 });
const things = [
  [
    10,
    () =>
      walkup(pen, -214, 6, 196, C.violet, {
        floors: 3,
        w: 128,
        awning: [C.coral.right, "#ffffff"],
      }),
  ],
  [12, () => walkup(pen, 30, 6, 140, C.coral, { floors: 2, w: 128, tank: false })],
  [
    14,
    () =>
      walkup(pen, 268, 6, 172, C.yellow, {
        floors: 3,
        w: 128,
        tank: false,
        awning: [C.violet.left, "#ffffff"],
      }),
  ],
  [300, () => tree(pen, -96, 190, 1.15)],
  [301, () => tree(pen, 150, 190, 1.15)],
  [500, () => cab(pen, -180, 318, 1.1)],
];
for (const [, draw] of things.sort((a, b) => a[0] - b[0])) draw();
otto(pen, ...pen.at(214, 214), 1.4);
await pen.save(process.argv[2] ?? "public/board/startups.webp", 560);
