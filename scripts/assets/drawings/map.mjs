// The Map page: a paper map with cities standing on it. node scripts/assets/drawings/map.mjs [out.webp]
import { C, empire, otto, tree } from "./buildings.mjs";
import { Pen } from "./pen.mjs";
import { block } from "./props.mjs";

const pen = new Pen({ width: 1500, height: 1150, origin: [750, 560], seed: 17, line: 4.6 });
const [W, D, N, RISE] = [600, 400, 4, 40];
const fold = W / N;
// The sheet rises and falls at its folds.
const lift = (u) => {
  const t = (((u % (fold * 2)) + fold * 2) % (fold * 2)) / fold;
  return RISE * (t < 1 ? t : 2 - t);
};
const M = (u, v, up = 0) => pen.at(u - W / 2, v - D / 2, lift(u) + up);
// A path drawn on the sheet, bent where the sheet bends.
const along = (points) =>
  points.flatMap((p, i) => {
    const q = points[i + 1];
    if (!q) return [p];
    const n = Math.max(1, Math.ceil(Math.abs(q[0] - p[0]) / 10));
    return Array.from({ length: n }, (_, k) => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]);
  }).map(([u, v]) => M(u, v));
const curve = (points) => {
  const out = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    for (let k = 0; k < 10; k++) {
      const t = k / 10;
      out.push([0, 1].map((x) => 0.5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t ** 3)));
    }
  }
  return [...out, points.at(-1)];
};

// its thickness, then each panel
pen.fill([...along([[0, D], [W, D], [W, 0]]).map(([x, y]) => [x, y + 9]), ...along([[W, 0], [W, D], [0, D]])], "#b9c5ee");
for (let i = 0; i < N; i++) pen.fill([M(i * fold, 0), M((i + 1) * fold, 0), M((i + 1) * fold, D), M(i * fold, D)], i % 2 ? "#cfe9c5" : "#e2f3d9");
// sea, river, roads, parks and blocks
const shore = curve([[0, 250], [70, 268], [130, 330], [210, 342], [250, 400]]);
pen.fill([...along([[0, 250], ...shore]), ...along([[250, D], [0, D]])], "#a9cbff");
pen.stroke(along(shore), { w: 3, wander: 0.3 });
const river = curve([[600, 60], [510, 90], [450, 170], [370, 190], [300, 270], [215, 344]]);
pen.stroke(along(river), { w: 25, wander: 0, colour: "#a9cbff", taper: 1 });
for (const road of [[[0, 120], [600, 120]], [[0, 206], [150, 206], [300, 206], [600, 290]], [[150, 0], [150, 320]], [[300, 0], [300, 400]], [[450, 0], [450, 400]]])
  pen.stroke(along(road), { w: 11, wander: 0, colour: "#ffffff", taper: 1 });
const patch = (u, v, w, d, colour) => pen.fill(along([[u, v], [u + w, v], [u + w, v + d], [u, v + d], [u, v]]), colour, { r: 0 });
for (const [u, v, w, d, c] of [[320, 18, 52, 40, "#f4c9c2"], [388, 20, 44, 38, "#ffe3a3"], [320, 72, 40, 32, "#ffe3a3"], [18, 20, 48, 40, "#ffe3a3"], [84, 24, 46, 32, "#f4c9c2"], [470, 320, 60, 46, "#f4c9c2"], [548, 322, 36, 44, "#ffe3a3"], [322, 330, 46, 42, "#ffe3a3"], [388, 322, 40, 48, "#b3d7a8"], [18, 140, 50, 48, "#b3d7a8"], [470, 200, 52, 46, "#b3d7a8"]]) patch(u, v, w, d, c);
// folds and edge
for (let i = 1; i < N; i++) pen.stroke([M(i * fold, 2), M(i * fold, D - 2)], { w: 2.4, colour: "#7f93d6", wander: 0.4 });
pen.outline(along([[0, 0], [W, 0], [W, D], [0, D]]), { r: 0, w: 5 });
pen.stroke(along([[0, D], [W, D], [W, 0]]).map(([x, y]) => [x, y + 9]), { w: 4 });

// the way from one to the next
const way = along(curve([[84, 100], [160, 150], [232, 104], [320, 196], [420, 236], [496, 300]]));
for (let i = 0; i + 3 < way.length; i += 5) pen.stroke(way.slice(i, i + 4), { w: 6, wander: 0, colour: C.coral.right, taper: 0.95 });

function roof(x0, y0, w, z, h, c, over = 4) {
  const P = (a, b, v) => pen.at(x0 + a, y0 + b, v);
  const [l, f, r, tip] = [P(-over, w + over, z), P(w + over, w + over, z), P(w + over, -over, z), P(w / 2, w / 2, z + h)];
  pen.fill([l, f, tip], c.left);
  pen.fill([f, r, tip], c.right);
  pen.outline([l, f, r, tip], { r: 3, w: 4.2 });
  pen.stroke([f, tip], { w: 3 });
}
// Paris: the tower
function paris() {
  const [x, y] = pen.origin;
  const c = C.violet;
  const at = (a, b) => [x + a, y - b];
  const leg = (s) => [at(s * 46, 0), at(s * 34, 46), at(s * 19, 98), at(s * 8, 168), at(s * 2.5, 232), at(0, 232), at(s * 1, 168), at(s * 7, 108), at(s * 14, 52), at(s * 22, 18), at(s * 26, 0)];
  pen.fill(leg(-1), c.left);
  pen.fill(leg(1), c.right);
  pen.fill([at(-9, 168), at(9, 168), at(20, 100), at(-20, 100)], c.left);
  for (const s of [-1, 1]) pen.outline(leg(s), { r: 2, w: 3.6 });
  for (const [v, half] of [[46, 41], [100, 25], [170, 13]]) pen.shape([at(-half, v), at(half, v), at(half - 2, v + 10), at(-half + 2, v + 10)], c.top, { r: 3, w: 3.4 });
  for (const [a, b, va, vb] of [[-15, 12, 114, 138], [12, -10, 138, 162], [-12, 10, 138, 162], [15, -12, 114, 138]]) pen.stroke([at(a, va), at(b, vb)], { w: 2.4, wander: 0.2 });
  pen.stroke([at(0, 232), at(0, 258)], { w: 4.4, wander: 0 });
}
// London: the clock
function london() {
  const b = block(pen, { x: -23, y: -23, w: 46, d: 46, h: 176 }, C.yellow);
  for (const on of [b.onLeft, b.onRight]) {
    pen.windows(on, 46, { from: 10, to: 118, across: 2, up: 3, size: 0.46, tall: 0.74, glass: C.yellow.glass, ink: 2 });
    const [cx, cy] = on(23, 147);
    pen.oval(cx, cy, 13, 17, "#ffffff", { w: 3 });
    pen.stroke([[cx, cy - 9], [cx, cy], [cx + 6, cy + 4]], { w: 2.6, wander: 0, taper: 0.95 });
  }
  b.ink();
  roof(-23, -23, 46, 176, 76, C.violet, 5);
}
// Kyoto: the pagoda
function kyoto() {
  let z = 0;
  for (const [w, h] of [[78, 34], [60, 28], [44, 24]]) {
    const b = block(pen, { x: -w / 2, y: -w / 2, z, w, d: w, h, r: 4 }, C.white);
    pen.windows(b.onLeft, w, { from: 6, to: h - 4, across: 3, up: 1, size: 0.5, tall: 0.8, glass: C.coral.glass, ink: 1.8 });
    pen.windows(b.onRight, w, { from: 6, to: h - 4, across: 3, up: 1, size: 0.5, tall: 0.8, glass: C.coral.glass, ink: 1.8 });
    b.ink();
    z += h;
    roof(-w / 2, -w / 2, w, z, 30, C.coral, 13);
    z += 16;
  }
  const tip = pen.at(0, 0, z + 12);
  pen.stroke([tip, [tip[0], tip[1] - 34]], { w: 4.4, wander: 0 });
}
function pin(u, v, c, k = 1) {
  const [x, y] = M(u, v);
  pen.oval(x, y, 11 * k, 5.5 * k, "#8ea6cf", { line: false });
  const drop = Array.from({ length: 23 }, (_, i) => {
    const a = Math.PI * (0.86 + (1.28 * i) / 22);
    return [x + Math.cos(a) * 27 * k, y - 62 * k + Math.sin(a) * 27 * k];
  });
  pen.shape([...drop, [x, y]], c.left, { r: 3, w: 5 });
  pen.oval(x, y - 62 * k, 10.5 * k, 10.5 * k, "#ffffff", { w: 3.6 });
}
const stand = [
  [118, () => pen.on(M(318, 34), () => empire(pen, 0, 0, C.sky, 0.56))],
  [100, () => pen.on(M(78, 92), london)],
  [300, () => pen.on(M(232, 96), paris)],
  [620, () => pen.on(M(496, 290), kyoto)],
  [470, () => pin(262, 262, C.coral, 1.1)],
  [350, () => pin(150, 206, C.yellow, 0.9)],
  [560, () => pin(540, 110, C.violet, 1.05)],
  [400, () => pen.on(M(410, 172), () => tree(pen, 0, 0, 0.9))],
  [401, () => pen.on(M(42, 176), () => tree(pen, 0, 0, 0.9))],
];
for (const [, draw] of stand.sort((a, b) => a[0] - b[0])) draw();

// a small boat, and a paper plane over it all
const [bx, by] = M(92, 342);
pen.shape([[bx - 34, by - 4], [bx + 34, by - 2], [bx + 20, by + 15], [bx - 20, by + 14]], C.coral.left, { r: 5, w: 4 });
pen.shape([[bx - 2, by - 8], [bx - 2, by - 60], [bx + 27, by - 12]], "#ffffff", { r: 3, w: 3.8 });
pen.shape([[bx - 8, by - 8], [bx - 8, by - 44], [bx - 26, by - 12]], C.yellow.left, { r: 3, w: 3.4 });
const [px, py] = [1080, 196];
const trail = Array.from({ length: 34 }, (_, i) => {
  const t = i / 33;
  return [px - 30 - 250 * t, py + 26 + 60 * Math.sin(t * 5.4) * (1 - t * 0.3) - 20 * t];
});
for (let i = 0; i + 2 < trail.length; i += 4) pen.stroke(trail.slice(i, i + 3), { w: 4, wander: 0, colour: "#7f93d6", taper: 0.9 });
pen.shape([[px + 74, py - 44], [px - 46, py - 4], [px - 12, py + 14]], "#ffffff", { r: 3, w: 4.6 });
pen.shape([[px + 74, py - 44], [px - 12, py + 14], [px - 8, py + 46]], C.sky.right, { r: 3, w: 4.2 });
pen.shape([[px + 74, py - 44], [px - 12, py + 14], [px + 30, py + 34]], C.sky.left, { r: 3, w: 4.6 });
otto(pen, ...pen.at(196, 286), 1.24);
await pen.save(process.argv[2] ?? "public/board/map.webp", 920);
