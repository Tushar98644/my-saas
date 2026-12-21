// The Resumes page: an open file box with a resume standing in it. node scripts/assets/drawings/resumes.mjs [out.webp]
import { C, otto } from "./buildings.mjs";
import { Pen } from "./pen.mjs";
import { block, lens, lineOn, page, pencil, tick } from "./props.mjs";

const pen = new Pen({ width: 1700, height: 1300, origin: [800, 760], seed: 29, line: 5 });
const [X, Y, W, D, H] = [-190, -110, 300, 220, 104];

const box = block(pen, { x: X, y: Y, w: W, d: D, h: H }, { ...C.violet, top: "#2c3f9c" });
pen.stroke([box.L[3], box.T[0], box.T[1]], { w: 4.6 });

// A file with its tab, standing in the box.
function folder(y, h, c, tab) {
  const b = block(pen, { x: X + 18, y, z: 40, w: W - 36, d: 13, h }, c);
  pen.shape([b.onLeft(tab, h - 3), b.onLeft(tab + 10, h + 26), b.onLeft(tab + 82, h + 26), b.onLeft(tab + 92, h - 3)], c.left, { r: 7, w: 4.4 });
  pen.fill([b.onLeft(tab + 4, h - 8), b.onLeft(tab + 88, h - 8), b.onLeft(tab + 88, h), b.onLeft(tab + 4, h)], c.left);
  pen.shape([b.onLeft(tab + 24, h + 6), b.onLeft(tab + 68, h + 6), b.onLeft(tab + 68, h + 17), b.onLeft(tab + 24, h + 17)], "#ffffff", { r: 3, w: 2 });
  b.ink();
  pen.fill([b.onLeft(tab + 3, h - 9), b.onLeft(tab + 89, h - 9), b.onLeft(tab + 89, h - 1), b.onLeft(tab + 3, h - 1)], c.left);
}
folder(-84, 168, C.coral, 14);
folder(-44, 150, C.yellow, 150);
const sheet = page(pen, { x: X + 62, y: -6, z: 44, w: 176, h: 268, rows: 7, head: C.violet.right });
lineOn(pen, sheet.onLeft, 14, 216, 58, C.coral.right, 8);
tick(pen, ...sheet.onLeft(166, 246), 1.35);
folder(38, 112, C.pink, 84);

// The box's near walls, over what stands in it.
pen.fill(box.L, C.violet.left);
pen.fill(box.R, C.violet.right);
pen.band(box.onLeft, W, 14, 11, C.violet.right, { line: 2.6 });
pen.band(box.onRight, D, 14, 11, "#3650bd", { line: 2.6 });
pen.stroke([box.L[0], box.L[1], box.R[1]], { w: 6 });
pen.stroke([box.L[0], box.L[3], box.L[2], box.R[2], box.R[1]], { w: 5.4 });
pen.stroke([box.L[1], box.L[2]], { w: 4.2 });
pen.shape([box.onLeft(96, 42), box.onLeft(204, 42), box.onLeft(204, 84), box.onLeft(96, 84)], "#ffffff", { r: 7, w: 4 });
lineOn(pen, box.onLeft, 112, 64, 64, C.coral.right, 9);
lineOn(pen, box.onLeft, 112, 51, 44);

// On the floor beside it.
pencil(pen, pen.at(-300, 152, 10), pen.at(-96, 214, 12), 15, C.yellow);
lens(pen, ...pen.at(-250, 46, 16), 30);
otto(pen, ...pen.at(250, 30), 1.5);
await pen.save(process.argv[2] ?? "public/board/resumes.webp", 920);
