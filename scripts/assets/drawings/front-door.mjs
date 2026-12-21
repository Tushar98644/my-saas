// The sign-in page: Otto holds the front door open, with a job in hand. node scripts/assets/drawings/front-door.mjs [out.webp]
import { C, otto, slant, slim, tree, waterTower } from "./buildings.mjs";
import { Pen } from "./pen.mjs";
import { block } from "./props.mjs";

const pen = new Pen({ width: 1900, height: 1700, origin: [950, 1010], seed: 23, line: 5 });

// The walk it all stands on.
const walk = block(
  pen,
  { x: -300, y: -215, w: 560, d: 480, h: 16, r: 12 },
  { left: "#dfe5f5", right: "#cdd6ee", top: "#f4f6fb" },
);
for (const u of [140, 280, 420])
  pen.stroke([walk.onTop(u, 300), walk.onTop(u, 476)], { w: 2.2, colour: "#c3cdee", wander: 0.4 });
pen.stroke([walk.onTop(4, 388), walk.onTop(556, 388)], { w: 2.2, colour: "#c3cdee", wander: 0.4 });
walk.ink();

// Behind: two neighbours.
pen.on(pen.at(0, 0, 16), () => {
  slim(pen, -286, -110, 262, C.yellow, { w: 92, across: 3 });
  slant(pen, 268, -118, 212, C.sky, 100);
});

// The building. Its door is on the left face.
const [X, Y, W, D, H] = [-150, -140, 304, 196, 408];
const house = pen.box({
  x: X,
  y: Y,
  z: 16,
  w: W,
  d: D,
  h: H,
  left: C.violet.left,
  right: C.violet.right,
  top: C.violet.top,
  line: 5,
});
const on = house.onLeft;
pen.windows(on, W, {
  from: 312,
  to: H - 10,
  across: 4,
  up: 2,
  glass: C.violet.glass,
  lit: C.violet.lit,
  size: 0.52,
  tall: 0.62,
  ink: 2.2,
  odds: 0.3,
});
pen.windows(house.onRight, D, {
  from: 40,
  to: H - 10,
  across: 3,
  up: 7,
  glass: C.violet.glass,
  lit: C.violet.lit,
  size: 0.5,
  tall: 0.62,
  ink: 2.2,
  odds: 0.22,
});
pen.band(on, W, 0, 30, C.violet.right, { line: 2.4 });
pen.band(house.onRight, D, 0, 30, "#3a50b8", { line: 2.4 });
house.ink();
const lip = (x, y, z, w, d) =>
  pen
    .box({
      x: x - 8,
      y: y - 8,
      z,
      w: w + 16,
      d: d + 16,
      h: 14,
      left: C.white.left,
      right: C.white.right,
      top: C.white.top,
      line: 4.4,
    })
    .ink();
lip(X, Y, 16 + H, W, D);
// Two more floors, set back, and the water tower.
const [x2, y2, w2, d2, z2] = [X + 34, Y + 26, 224, 130, 30 + H];
const upper = pen.box({
  x: x2,
  y: y2,
  z: z2,
  w: w2,
  d: d2,
  h: 128,
  left: C.violet.left,
  right: C.violet.right,
  top: C.violet.top,
  line: 5,
});
pen.windows(upper.onLeft, w2, {
  from: 12,
  to: 118,
  across: 4,
  up: 2,
  glass: C.violet.glass,
  lit: C.violet.lit,
  size: 0.5,
  tall: 0.6,
  ink: 2.2,
  odds: 0.4,
});
pen.windows(upper.onRight, d2, {
  from: 12,
  to: 118,
  across: 2,
  up: 2,
  glass: C.violet.glass,
  lit: C.violet.lit,
  size: 0.46,
  tall: 0.6,
  ink: 2.2,
  odds: 0.3,
});
upper.ink();
lip(x2, y2, z2 + 128, w2, d2);
waterTower(pen, pen.at(x2 + 92, y2 + 62, z2 + 142), 1.9);

// The doorway: light inside, and a frame around it.
const [a, b, lo, hi] = [94, 214, 34, 234];
pen.shape(
  [on(a - 13, lo - 6), on(b + 13, lo - 6), on(b + 13, hi + 13), on(a - 13, hi + 13)],
  C.white.left,
  { r: 3, w: 4 },
);
pen.shape([on(a, lo), on(b, lo), on(b, hi), on(a, hi)], "#fff0bd", { r: 2, w: 4 });
// the room behind: its floor, and a picture on the wall
pen.fill(
  [
    on(a + 2, lo + 2),
    on(b - 2, lo + 2),
    on(b - 2, lo + 40),
    on(a + 34, lo + 52),
    on(a + 2, lo + 30),
  ],
  C.coral.top,
);
pen.stroke([on(a + 3, lo + 30), on(a + 34, lo + 52), on(b - 3, lo + 40)], { w: 2.4, wander: 0.2 });
pen.stroke([on(a + 34, lo + 52), on(a + 34, hi - 3)], { w: 2.4, wander: 0.2 });
pen.shape(
  [on(a + 50, lo + 96), on(a + 88, lo + 96), on(a + 88, lo + 140), on(a + 50, lo + 140)],
  "#ffffff",
  { r: 3, w: 2.6 },
);
pen.fill(
  [on(a + 56, lo + 102), on(a + 82, lo + 102), on(a + 82, lo + 116), on(a + 56, lo + 122)],
  C.sky.right,
);
// windows at each side of the door
for (const u of [22, 244])
  pen.shape([on(u, 96), on(u + 42, 96), on(u + 42, 206), on(u, 206)], C.violet.lit, {
    r: 4,
    w: 3.2,
  });
for (const u of [22, 244]) {
  pen.stroke([on(u + 21, 97), on(u + 21, 205)], { w: 2.4, wander: 0.2 });
  pen.stroke([on(u, 151), on(u + 42, 151)], { w: 2.4, wander: 0.2 });
}

// Two steps up to it.
const face = Y + D;
const step = (x, w, d, h) =>
  block(
    pen,
    { x, y: face, z: 16, w, d, h, r: 6 },
    { left: "#ffffff", right: C.white.right, top: C.white.top },
  ).ink();
step(X + 56, 196, 112, 17);
step(X + 74, 160, 66, 34);

// The awning over the steps.
const [top, out, drop] = [300, 70, 30];
const n = 9;
const [u0, u1] = [62, 246];
const near = (i) => pen.at(X + u0 + ((u1 - u0) / n) * i, face, 16 + top);
const far = (i) => pen.at(X + u0 + ((u1 - u0) / n) * i, face + out, 16 + top - drop);
const under = (i) => pen.at(X + u0 + ((u1 - u0) / n) * i, face + out, 16 + top - drop - 20);
pen.shape(
  [pen.at(X + u1, face, 16 + top), far(n), under(n), pen.at(X + u1, face, 16 + top - 22)],
  C.coral.right,
  { r: 2, w: 3.6 },
);
for (let i = 0; i < n; i++) {
  const c = i % 2 ? "#ffffff" : C.coral.left;
  pen.fill([near(i), near(i + 1), far(i + 1), far(i)], c);
  const m = [(under(i)[0] + under(i + 1)[0]) / 2, (under(i)[1] + under(i + 1)[1]) / 2 + 8];
  pen.shape([far(i), far(i + 1), under(i + 1), m, under(i)], i % 2 ? "#eef2ff" : C.coral.right, {
    r: 3,
    w: 2.6,
  });
}
pen.outline([near(0), near(n), far(n), far(0)], { r: 2, w: 4.4 });

// The door itself, swung out to the left.
const hinge = X + a;
const leaf = (v, z) => pen.at(hinge, face + v, 16 + z);
pen.shape([leaf(0, lo), leaf(104, lo), leaf(104, hi - 2), leaf(0, hi - 2)], C.coral.right, {
  r: 3,
  w: 5,
});
pen.shape(
  [leaf(16, lo + 100), leaf(88, lo + 100), leaf(88, hi - 22), leaf(16, hi - 22)],
  "#dcebff",
  { r: 4, w: 3 },
);
pen.shape(
  [leaf(16, lo + 16), leaf(88, lo + 16), leaf(88, lo + 82), leaf(16, lo + 82)],
  C.coral.left,
  { r: 4, w: 3 },
);
pen.oval(...leaf(95, lo + 96), 5.5, 6.5, C.yellow.left, { w: 3 });

// A plant at each side.
const pot = (x, y) => {
  const p = block(pen, { x: x - 20, y: y - 20, z: 16, w: 40, h: 34, r: 5 }, C.yellow);
  p.ink();
  pen.on(pen.at(x, y, 46), () => tree(pen, 0, 0, 1.15));
};
pot(X + 288, face + 30);

// A lamp at the corner of the walk.
const [lx, ly] = pen.at(244, 92, 16);
pen.oval(lx, ly, 13, 7, "#56607c", { w: 3.4 });
pen.stroke(
  [
    [lx, ly],
    [lx, ly - 176],
  ],
  { w: 8, taper: 0.95 },
);
pen.shape(
  [
    [lx - 15, ly - 176],
    [lx + 15, ly - 176],
    [lx + 20, ly - 212],
    [lx - 20, ly - 212],
  ],
  C.yellow.top,
  { r: 3, w: 3.6 },
);
pen.shape(
  [
    [lx - 25, ly - 211],
    [lx + 25, ly - 211],
    [lx, ly - 234],
  ],
  "#56607c",
  { r: 3, w: 3.6 },
);

// Otto on the walk by the door, a job in hand.
otto(pen, ...pen.at(X - 22, face + 108, 16), 1.6, {
  holding: false,
  hand: (P) => {
    pen.shape([P(34, -130), P(92, -119), P(81, -58), P(23, -69)], "#ffffff", { r: 5, w: 3.8 });
    pen.fill([P(46, -118), P(70, -113.5), P(68.4, -105), P(44.4, -109.5)], C.violet.right, {
      r: 3,
    });
    for (const [i, long] of [38, 30].entries())
      pen.stroke([P(43 - i * 2, -99 + i * 11), P(43 - i * 2 + long, -92 + i * 11)], {
        w: 3.4,
        wander: 0,
        colour: "#9fb0e6",
      });
    pen.oval(...P(75, -67), 10.5 * 1.6, 10.5 * 1.6, C.coral.left, { w: 3 });
    pen.stroke([P(70.4, -67), P(73.8, -63.4), P(80, -71)], {
      w: 5,
      colour: "#ffffff",
      wander: 0,
      taper: 0.95,
    });
  },
});
await pen.save(process.argv[2] ?? "public/board/front-door.webp", 900);
