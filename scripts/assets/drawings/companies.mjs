// The Companies page: a New York block full of employers. node scripts/assets/drawings/companies.mjs [out.webp]
import {
  C,
  cab,
  chrysler,
  empire,
  glassTower,
  otto,
  slant,
  slim,
  stepped,
  tree,
  walkup,
} from "./buildings.mjs";
import { Pen } from "./pen.mjs";
import { street } from "./street.mjs";

const pen = new Pen({ width: 1600, height: 1250, origin: [800, 760], seed: 11 });
street(pen);
const things = [
  [-60, () => empire(pen, 10, -60, C.violet, 1.1)],
  [-40, () => slim(pen, -250, -40, 372, C.yellow, { w: 74 })],
  [-30, () => chrysler(pen, 262, -30, C.white, 0.96)],
  [60, () => stepped(pen, -396, 70, 196, C.pink, 112)],
  [66, () => slim(pen, 406, 70, 246, C.sky, { w: 88, across: 4 })],
  [70, () => glassTower(pen, -124, 78, C.sky, 0.84)],
  [80, () => slant(pen, 140, 84, 214, C.coral, 96)],
  [215, () => walkup(pen, -264, 212, 158, C.coral, { floors: 3 })],
  [216, () => slim(pen, 6, 214, 182, C.white, { w: 104, across: 4, up: 5 })],
  [
    217,
    () => walkup(pen, 272, 212, 144, C.yellow, { floors: 3, awning: [C.coral.right, "#ffffff"] }),
  ],
  [390, () => tree(pen, -150, 392, 1.1)],
  [391, () => tree(pen, 150, 392, 1.1)],
  [600, () => cab(pen, -232, 432, 1.08)],
];
for (const [, draw] of things.sort((a, b) => a[0] - b[0])) draw();
otto(pen, ...pen.at(232, 232), 1.26);
await pen.save(process.argv[2] ?? "public/board/companies.webp", 920);
