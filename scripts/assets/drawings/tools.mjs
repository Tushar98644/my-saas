// The Tools page: an open toolbox of what you apply with. node scripts/assets/drawings/tools.mjs [out.webp]
import { C, otto } from "./buildings.mjs";
import { Pen } from "./pen.mjs";
import { block, envelope, lens, lineOn, page, pencil, tick } from "./props.mjs";

const pen = new Pen({ width: 1700, height: 1200, origin: [800, 640], seed: 41, line: 5 });
const deep = "#c94f3d";
const [X, Y, W, D, H] = [-215, -85, 430, 170, 112];
// The lid, open and leaning back.
const back = (u, v) => pen.at(X + u, Y - v * 0.5, H + v);
pen.shape([back(W, 0), pen.at(X + W, Y - 24, H - 6), pen.at(X + W, Y - 80, H + 106), back(W, 112)], deep, { r: 5, w: 5 });
pen.shape([back(0, 112), back(W, 112), pen.at(X + W, Y - 80, H + 106), pen.at(X, Y - 80, H + 106)], C.coral.top, { r: 5, w: 5 });
pen.shape([back(160, 108), back(160, 146), back(270, 146), back(270, 108), back(252, 108), back(252, 128), back(178, 128), back(178, 108)], C.yellow.left, { r: 7, w: 4.6 });
pen.shape([back(0, 0), back(W, 0), back(W, 112), back(0, 112)], C.coral.right, { r: 8, w: 5.4 });
pen.shape([back(20, 14), back(W - 20, 14), back(W - 20, 98), back(20, 98)], C.coral.top, { r: 10, w: 3 });

const box = block(pen, { x: X, y: Y, w: W, d: D, h: H }, { ...C.coral, top: "#9c3a35" });
pen.stroke([box.L[3], box.T[0], box.T[1]], { w: 4.6 });

// What stands in it, back to front.
const ruler = block(pen, { x: -190, y: -56, z: 50, w: 58, d: 14, h: 208 }, C.yellow);
for (let v = 78, i = 0; v < 202; v += 13, i++) pen.stroke([ruler.onLeft(58, v), ruler.onLeft(58 - (i % 4 ? 17 : 31), v)], { w: 3, wander: 0.2, taper: 0.9 });
ruler.ink();
const sheet = page(pen, { x: -108, y: -44, z: 56, w: 126, h: 188, rows: 4 });
tick(pen, ...sheet.onLeft(118, 164), 0.95);
pencil(pen, pen.at(82, -40, 84), pen.at(112, -44, 322), 20, C.yellow);
pencil(pen, pen.at(142, -20, 84), pen.at(184, -22, 258), 17, C.violet);
const keys = block(pen, { x: -186, y: 20, z: 46, w: 96, d: 28, h: 140 }, C.violet);
const k = keys.onLeft;
pen.shape([k(12, 102), k(84, 102), k(84, 127), k(12, 127)], "#dcebff", { r: 6, w: 3 });
for (const u of [56, 70]) pen.stroke([k(u, 108), k(u, 121)], { w: 4.2, wander: 0, taper: 0.95 });
for (let i = 0; i < 3; i++) pen.shape([k(12 + i * 26, 70), k(32 + i * 26, 70), k(32 + i * 26, 91), k(12 + i * 26, 91)], i === 2 ? C.yellow.left : "#ffffff", { r: 6, w: 3 });
keys.ink();
envelope(pen, { x: -26, y: 30, z: 58, w: 144, h: 88, c: C.sky });

// The box's near walls, over all of it.
pen.fill(box.L, C.coral.left);
pen.fill(box.R, C.coral.right);
pen.band(box.onLeft, W, 16, 12, C.coral.right, { line: 2.6 });
pen.band(box.onRight, D, 16, 12, deep, { line: 2.6 });
pen.stroke([box.L[0], box.L[1], box.R[1]], { w: 6 });
pen.stroke([box.L[0], box.L[3], box.L[2], box.R[2], box.R[1]], { w: 5.4 });
pen.stroke([box.L[1], box.L[2]], { w: 4.2 });
for (const u of [58, 342]) pen.shape([box.onLeft(u, 82), box.onLeft(u + 30, 82), box.onLeft(u + 30, 120), box.onLeft(u, 120)], C.yellow.left, { r: 6, w: 4 });
pen.shape([box.onLeft(163, 42), box.onLeft(267, 42), box.onLeft(267, 92), box.onLeft(163, 92)], "#ffffff", { r: 8, w: 4 });
lineOn(pen, box.onLeft, 179, 69, 72, C.violet.right, 10);
lineOn(pen, box.onLeft, 179, 53, 46);

// On the floor beside it.
const pad = block(pen, { x: -330, y: 120, w: 118, d: 88, h: 12, r: 5 }, C.white);
for (let i = 0; i < 3; i++) pen.fill([pad.onTop(16, 18 + i * 20), pad.onTop(16 + [80, 62, 74][i], 18 + i * 20), pad.onTop(16 + [80, 62, 74][i], 26 + i * 20), pad.onTop(16, 26 + i * 20)], i ? "#c3cdee" : C.violet.right, { r: 3 });
pad.ink();
lens(pen, ...pen.at(-212, 176, 16), 30);
otto(pen, ...pen.at(318, -18), 1.5);
await pen.save(process.argv[2] ?? "public/board/tools.webp", 920);
