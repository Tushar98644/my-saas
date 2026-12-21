// The Salaries page: a street where each tower pays more than the last. node scripts/assets/drawings/salaries.mjs [out.webp]
import { C, cab, chrysler, empire, otto, slim, spot, stepped, tree, walkup } from "./buildings.mjs";
import { Pen } from "./pen.mjs";
import { street } from "./street.mjs";

const pen = new Pen({ width: 1600, height: 1300, origin: [800, 800], seed: 23 });
street(pen);

// A roof sign on its frame, as on the old factories along the river.
function sign(s, t, h, w, mark) {
  const { x, y } = spot(s, t, w);
  const P = (u, v) => pen.at(x + w * 0.5 + (u - 0.5) * 92, y + w * 0.62, h + v);
  for (const u of [0.1, 0.5, 0.9]) pen.stroke([P(u, 0), P(u, 26)], { w: 3.2, wander: 0.2, taper: 0.9 });
  pen.stroke([P(0.1, 2), P(0.5, 24)], { w: 2, wander: 0.2 });
  pen.stroke([P(0.9, 2), P(0.5, 24)], { w: 2, wander: 0.2 });
  pen.shape([P(-0.04, 24), P(1.04, 24), P(1.04, 98), P(-0.04, 98)], C.coral.right, { r: 9, w: 4 });
  pen.shape([P(0.04, 31), P(0.96, 31), P(0.96, 91), P(0.04, 91)], "#ffffff", { r: 7, w: 2 });
  mark(P);
}
function dollar(P) {
  const bow = [[0.69, 74], [0.6, 80], [0.42, 80], [0.31, 73], [0.33, 65], [0.5, 61], [0.67, 57], [0.69, 48], [0.58, 41], [0.4, 41], [0.31, 48]];
  pen.stroke(bow.map(([u, v]) => P(u, v)), { w: 8.5, wander: 0, colour: C.violet.right, taper: 0.95 });
  pen.stroke([P(0.5, 34), P(0.5, 88)], { w: 4.6, wander: 0, colour: C.violet.right, taper: 0.95 });
}

const things = [
  [-70, () => { empire(pen, 150, -70, C.violet, 1.22); }],
  [-40, () => slim(pen, -110, -40, 286, C.yellow, { w: 84, across: 4 })],
  [-20, () => chrysler(pen, 372, 0, C.white, 0.86)],
  [60, () => stepped(pen, -330, 70, 128, C.pink, 112)],
  [75, () => slim(pen, 22, 84, 214, C.sky, { w: 94, across: 4 })],
  [210, () => walkup(pen, -190, 214, 122, C.coral, { floors: 2, tank: false })],
  [212, () => { slim(pen, 262, 190, 196, C.yellow, { w: 112, across: 5, up: 6 }); sign(262, 190, 196, 112, dollar); }],
  [390, () => tree(pen, -330, 270, 1.1)],
  [391, () => tree(pen, 150, 400, 1.1)],
  [600, () => cab(pen, -232, 432, 1.08)],
];
for (const [, draw] of things.sort((a, b) => a[0] - b[0])) draw();
otto(pen, ...pen.at(232, 232), 1.26);
await pen.save(process.argv[2] ?? "public/board/salaries.webp", 920);
