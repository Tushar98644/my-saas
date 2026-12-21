// One company's page: an empty desk, for the next person they hire. node scripts/assets/drawings/company.mjs [out.webp]
import { C, otto, tree } from "./buildings.mjs";
import { INK, Pen } from "./pen.mjs";
import { GREY, block, lineOn, tick } from "./props.mjs";

const pen = new Pen({ width: 1700, height: 1300, origin: [830, 690], seed: 31, line: 5 });
const floor = block(
  pen,
  { x: -290, y: -210, w: 540, d: 470, h: 14, r: 12 },
  { left: "#dfe5f5", right: "#cdd6ee", top: "#f4f6fb" },
);
for (let i = 1; i < 5; i++)
  pen.stroke([floor.onTop(i * 108, 4), floor.onTop(i * 108, 466)], {
    w: 2,
    colour: "#d5dcf1",
    wander: 0.4,
  });
floor.ink();

// The desk: two ends and a top.
const z = 14;
const left = block(pen, { x: -176, y: -120, z, w: 22, d: 150, h: 128, r: 4 }, C.white);
left.ink();
const drawers = block(pen, { x: 78, y: -120, z, w: 104, d: 150, h: 128, r: 5 }, C.violet);
for (const v of [12, 50, 88]) {
  pen.shape(
    [
      drawers.onLeft(12, v),
      drawers.onLeft(92, v),
      drawers.onLeft(92, v + 30),
      drawers.onLeft(12, v + 30),
    ],
    C.violet.top,
    { r: 4, w: 3 },
  );
  pen.stroke([drawers.onLeft(42, v + 15), drawers.onLeft(62, v + 15)], {
    w: 5,
    wander: 0,
    taper: 0.95,
  });
}
drawers.ink();
const top = block(pen, { x: -196, y: -134, z: z + 128, w: 396, d: 178, h: 18, r: 6 }, C.yellow);
top.ink();
const on = z + 146;

// On it, back to front: a lamp, the screen, a plant, a mug.
const [lx, ly] = pen.at(-150, -88, on);
pen.oval(lx, ly, 26, 13, C.coral.right, { w: 4 });
pen.stroke(
  [
    [lx, ly - 3],
    [lx - 12, ly - 92],
    [lx + 26, ly - 150],
  ],
  { w: 8, taper: 0.95 },
);
pen.shape(
  [
    [lx + 14, ly - 172],
    [lx + 46, ly - 160],
    [lx + 66, ly - 108],
    [lx + 4, ly - 128],
  ],
  C.coral.left,
  { r: 7, w: 4.4 },
);
block(pen, { x: -30, y: -78, z: on, w: 88, d: 46, h: 9, r: 5 }, C.white).ink();
block(pen, { x: 4, y: -62, z: on + 9, w: 22, d: 12, h: 30, r: 3 }, C.white).ink();
const screen = block(pen, { x: -76, y: -64, z: on + 34, w: 182, d: 16, h: 118, r: 9 }, C.violet);
pen.shape(
  [screen.onLeft(11, 13), screen.onLeft(171, 13), screen.onLeft(171, 107), screen.onLeft(11, 107)],
  "#ffffff",
  { r: 6, w: 3 },
);
lineOn(pen, screen.onLeft, 26, 80, 70, C.violet.right, 12);
for (const [i, long] of [104, 88, 60].entries())
  lineOn(pen, screen.onLeft, 26, 60 - i * 17, long, GREY, 8);
screen.ink();
tick(pen, ...screen.onLeft(150, 30), 0.82);
const keys = block(pen, { x: -50, y: -10, z: on, w: 124, d: 38, h: 8, r: 5 }, C.white);
for (const v of [12, 24])
  pen.stroke([keys.onTop(10, v), keys.onTop(114, v)], { w: 3, colour: GREY, wander: 0.2 });
keys.ink();
const pot = block(pen, { x: 138, y: -104, z: on, w: 36, d: 36, h: 30, r: 5 }, C.pink);
pot.ink();
pen.on(pen.at(156, -86, on + 27), () => tree(pen, 0, 0, 1.2));

// The chair, turned round and waiting.
const [cx, cy] = pen.at(-70, 118, z);
for (const [dx, dy] of [
  [-46, 2],
  [46, 2],
  [-22, 22],
  [24, 22],
]) {
  pen.stroke(
    [
      [cx, cy - 14],
      [cx + dx, cy + dy],
    ],
    { w: 8, wander: 0, taper: 0.95 },
  );
  pen.oval(cx + dx, cy + dy + 5, 7, 7, INK, { line: false });
}
pen.stroke(
  [
    [cx, cy - 10],
    [cx, cy - 60],
  ],
  { w: 12, wander: 0, taper: 1 },
);
block(
  pen,
  { x: -126, y: 70, z: z + 112, w: 18, d: 96, h: 116, r: 12 },
  { left: C.coral.right, right: C.coral.left, top: C.coral.top },
).ink();
block(pen, { x: -116, y: 68, z: z + 56, w: 104, d: 100, h: 22, r: 10 }, C.coral).ink();
pen.stroke([pen.at(-118, 118, z + 70), pen.at(-118, 118, z + 118)], { w: 9, wander: 0, taper: 1 });

otto(pen, ...pen.at(196, 138, z), 1.62);
await pen.save(process.argv[2] ?? "public/board/company.webp", 920);
