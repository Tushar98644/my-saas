// New York buildings for the pen drawings, each placed by where it stands across the picture (s) and how near (t).
import { INK } from "./pen.mjs";

// slop-ok: the yellow is the New York cab's and lit windows, solid ink-drawn paint and never a panel, border or number.
export const C = {
  violet: { left: "#6c84ec", right: "#465fcf", top: "#a9b8f8", glass: "#2c3f9c", lit: "#ffe08a" },
  sky: { left: "#bfd8ff", right: "#8fb5f4", top: "#e4efff", glass: "#5b86dd", lit: "#ffffff" },
  coral: { left: "#ff9c8b", right: "#e87562", top: "#ffc9bd", glass: "#7c2f3a", lit: "#ffe9a6" },
  yellow: { left: "#ffd974", right: "#f3b846", top: "#ffeeb8", glass: "#5169d6", lit: "#fffaf0" },
  white: { left: "#ffffff", right: "#d6ddf6", top: "#f2f5ff", glass: "#7288d8", lit: "#ffe08a" },
  pink: { left: "#ffd0d8", right: "#f5a6b5", top: "#ffe8ec", glass: "#a34560", lit: "#fff3c4" },
  road: "#e3e7f2",
  walk: "#f4f6fb",
  leaf: "#8fcf8c",
  leafDark: "#5eaf6a",
};

// The back corner of a w by d footprint whose middle stands at s, t.
export const spot = (s, t, w, d = w) => ({ x: (t + s) / 2 - w / 2, y: (t - s) / 2 - d / 2 });

function tier(pen, s, t, w, z, h, c, opts = {}) {
  const b = pen.box({ ...spot(s, t, w), z, w, h, left: c.left, right: c.right, top: c.top, ...opts });
  return b;
}
const both = (b, draw) => {
  draw(b.onLeft, b.w, true);
  draw(b.onRight, b.d, false);
};

// Tall narrow strips of windows, the way the Empire State Building wears them.
function strips(pen, b, { from = 8, to = b.h - 10, n = 4, glass, parts = 1, side = 0.12 }) {
  both(b, (on, wide) =>
    pen.windows(on, wide, { from, to, across: n, up: parts, size: 0.46, tall: 0.94, glass, ink: 1.5, side }),
  );
}

export function empire(pen, s, t, c = C.violet, k = 1) {
  let z = 0;
  const steps = [
    [132, 62, 5], [112, 150, 5], [88, 120, 4], [64, 44, 3], [44, 26, 2],
  ];
  steps.forEach(([w, h, n], i) => {
    const b = tier(pen, s, t, w * k, z, h * k, c, { r: 4 });
    strips(pen, b, { n, glass: c.glass, parts: i === 1 ? 3 : i === 2 ? 2 : 1, from: i ? 7 : 18 });
    b.ink();
    z += h * k;
  });
  const b = tier(pen, s, t, 24 * k, z, 34 * k, C.white, { r: 4 });
  strips(pen, b, { n: 1, glass: c.glass, from: 5, to: 30 * k });
  b.ink();
  z += 34 * k;
  const p = pen.at((t + s) / 2, (t - s) / 2, z);
  pen.shape([[p[0] - 7, p[1] + 2], [p[0] - 3, p[1] - 34], [p[0] + 3, p[1] - 34], [p[0] + 7, p[1] + 2]], C.white.right, { w: 2.6 });
  pen.stroke([[p[0], p[1] - 34], [p[0], p[1] - 78]], { w: 4, taper: 0.5 });
}

// The Chrysler Building: a plain shaft under a crown of arches.
export function chrysler(pen, s, t, c = C.white, k = 1) {
  const base = tier(pen, s, t, 126 * k, 0, 70 * k, c);
  both(base, (on, w) => pen.windows(on, w, { from: 22, to: 64 * k, across: 5, up: 2, glass: c.glass, lit: c.lit, size: 0.5 }));
  base.ink();
  const shaft = tier(pen, s, t, 98 * k, 70 * k, 232 * k, c);
  both(shaft, (on, w) => pen.windows(on, w, { from: 8, to: 222 * k, across: 4, up: 10, glass: c.glass, lit: c.lit, size: 0.52, tall: 0.58, ink: 1.3 }));
  shaft.ink();
  let z = 302 * k;
  const crown = C.yellow;
  [[98, 46], [80, 38], [60, 32], [40, 26], [22, 22]].forEach(([w, h]) => {
    w *= k; h *= k;
    const b = tier(pen, s, t, w, z, h, { left: C.white.right, right: "#b9c5ee", top: C.white.top }, { r: 5 });
    both(b, (on, wide, light) => {
      const arch = (size) =>
        Array.from({ length: 15 }, (_, i) => {
          const a = Math.PI * (i / 14);
          return on(wide / 2 - Math.cos(a) * wide * size, Math.sin(a) * h * 0.92 * (size / 0.46));
        });
      pen.shape(arch(0.46), light ? crown.left : crown.right, { w: 2 });
      const inner = arch(0.27);
      if (w > 30) pen.shape(inner, light ? c.glass : "#33479f", { w: 1.6 });
    });
    b.ink();
    z += h;
  });
  const p = pen.at((t + s) / 2, (t - s) / 2, z);
  pen.shape([[p[0] - 8, p[1] + 3], [p[0], p[1] - 84], [p[0] + 8, p[1] + 3]], crown.left, { w: 2.6 });
}

// A glass tower whose faces turn as they rise, like One World Trade Center.
export function glassTower(pen, s, t, c = C.sky, k = 1) {
  const w = 112 * k;
  const foot = tier(pen, s, t, w, 0, 46 * k, C.white);
  strips(pen, foot, { n: 7, glass: c.glass, from: 6, to: 40 * k });
  foot.ink();
  const { x, y } = spot(s, t, w);
  const [lo, hi] = [46 * k, 400 * k];
  const P = (a, b, z) => pen.at(x + a * w, y + b * w, z);
  const base = { l: P(0, 1, lo), f: P(1, 1, lo), r: P(1, 0, lo) };
  const top = { l: P(0.5, 1, hi), r: P(1, 0.5, hi), b: P(0.5, 0, hi), a: P(0, 0.5, hi) };
  pen.fill([base.l, base.f, top.l], c.left);
  pen.fill([base.f, base.r, top.r], "#a9c8fb");
  pen.fill([base.f, top.r, top.l], c.right);
  pen.fill([base.l, top.l, top.a], "#dceaff");
  pen.fill([base.r, top.r, top.b], "#7ba4ea");
  const mix = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
  for (let i = 1; i < 15; i++) {
    const u = i / 15;
    pen.stroke([mix(base.l, top.l, u), mix(base.f, top.l, u)], { w: 1.5, wander: 0.3 });
    pen.stroke([mix(base.f, top.l, u), mix(base.f, top.r, u)], { w: 1.5, wander: 0.3 });
    pen.stroke([mix(base.f, top.r, u), mix(base.r, top.r, u)], { w: 1.5, wander: 0.3 });
  }
  pen.fill([top.a, top.l, top.r, top.b], "#f3f8ff");
  pen.outline([base.l, base.f, base.r, top.b, top.a], { w: 4.2, r: 3 });
  pen.stroke([base.f, top.l], { w: 2.8 });
  pen.stroke([base.f, top.r], { w: 2.8 });
  pen.stroke([base.l, top.l], { w: 2.8 });
  pen.stroke([base.r, top.r], { w: 2.8 });
  pen.stroke([top.a, top.l, top.r, top.b], { w: 2.8 });
  const m = pen.at((t + s) / 2, (t - s) / 2, hi);
  pen.oval(m[0], m[1], 20 * k, 10 * k, C.white.left, { w: 2.4 });
  pen.stroke([m, [m[0], m[1] - 84 * k]], { w: 5 });
}

// A thin tower that is all square windows.
export function slim(pen, s, t, h, c = C.white, { w = 66, across = 3, up = Math.round(h / 27), size = 0.6 } = {}) {
  const b = tier(pen, s, t, w, 0, h, c);
  both(b, (on, wide) => pen.windows(on, wide, { from: 16, to: h - 10, across, up, glass: c.glass, lit: c.lit, size, tall: 0.62, ink: 1.4 }));
  b.ink();
  return b;
}

// A tower with a roof cut at a slant.
export function slant(pen, s, t, h, c = C.yellow, w = 100) {
  const b = tier(pen, s, t, w, 0, h, c);
  both(b, (on, wide) => {
    const n = Math.round(h / 25);
    for (let i = 0; i < n; i++) pen.band(on, wide, 14 + ((h - 22) / n) * i, ((h - 22) / n) * 0.5, c.glass, { from: 7, line: 1.5 });
  });
  const { x, y } = spot(s, t, w);
  const P = (a, d, z) => pen.at(x + a, y + d, h + z);
  const rise = w * 0.82;
  pen.fill([P(0, w, 0), P(w, w, 0), P(w, 0, rise), P(0, 0, rise)], c.top);
  pen.fill([P(w, w, 0), P(w, 0, 0), P(w, 0, rise)], c.right);
  for (const u of [0.25, 0.5, 0.75])
    pen.stroke([P(w * u, w, 0), P(w * u, 0, rise)], { w: 1.6, wander: 0.5 });
  pen.stroke([P(0, w * 0.5, rise * 0.5), P(w, w * 0.5, rise * 0.5)], { w: 1.6, wander: 0.5 });
  pen.outline([P(0, w, -h), P(w, w, -h), P(w, 0, -h), P(w, 0, rise), P(0, 0, rise), P(0, w, 0)], { r: 5 });
  pen.stroke([P(0, w, 0), P(w, w, 0), P(w, 0, rise)], { w: 3 });
  pen.stroke([P(w, w, -h), P(w, w, 0)], { w: 3 });
}

export function waterTower(pen, p, k = 1) {
  const [x, y] = p;
  const leg = (a, b) => pen.stroke([[x + a * k, y], [x + b * k, y - 26 * k]], { w: 2.8, wander: 0.4 });
  leg(-15, -12); leg(0, 0); leg(15, 12);
  pen.stroke([[x - 14 * k, y - 8 * k], [x + 13 * k, y - 18 * k]], { w: 1.8 });
  const body = [[x - 17 * k, y - 24 * k], [x + 17 * k, y - 24 * k], [x + 16 * k, y - 58 * k], [x - 16 * k, y - 58 * k]];
  pen.shape(body, "#f0a868", { r: 3, w: 3 });
  for (const a of [-8, 0, 8]) pen.stroke([[x + a * k, y - 26 * k], [x + a * k, y - 56 * k]], { w: 1.4, wander: 0.3 });
  pen.shape([[x - 20 * k, y - 57 * k], [x + 20 * k, y - 57 * k], [x, y - 80 * k]], C.coral.right, { r: 3, w: 3 });
}

// A walk-up: cornice, shop awning and a water tower.
export function walkup(pen, s, t, h, c = C.coral, { w = 112, floors = 4, tank = true, awning = [C.violet.left, "#ffffff"] } = {}) {
  const b = tier(pen, s, t, w, 0, h, c);
  const shop = 46;
  both(b, (on, wide) => {
    pen.windows(on, wide, { from: shop + 12, to: h - 16, across: 3, up: floors, glass: c.glass, lit: c.lit, size: 0.5, tall: 0.6, ink: 1.8, side: 0.08 });
    const glass = [on(wide * 0.1, 5), on(wide * 0.62, 5), on(wide * 0.62, 30), on(wide * 0.1, 30)];
    pen.shape(glass, "#dcebff", { r: 3, w: 2 });
    pen.shape([on(wide * 0.7, 0), on(wide * 0.9, 0), on(wide * 0.9, 32), on(wide * 0.7, 32)], c.glass, { r: 3, w: 2 });
  });
  b.ink();
  // the awning, pulled out over the walk
  const out = 15;
  const stripes = 8;
  const { x, y } = spot(s, t, w);
  const slope = (near, far, a, colour) => pen.fill([near(a), near(a + 1), far(a + 1), far(a)], colour);
  for (const right of [false, true]) {
    const hi = (i) => right ? pen.at(x + w, y + w - (w / stripes) * i, shop) : pen.at(x + (w / stripes) * i, y + w, shop);
    const lo = (i) => right ? pen.at(x + w + out, y + w - (w / stripes) * i, shop - 17) : pen.at(x + (w / stripes) * i, y + w + out, shop - 17);
    for (let i = 0; i < stripes; i++) slope(hi, lo, i, awning[i % 2]);
    pen.outline([hi(0), hi(stripes), lo(stripes), lo(0)], { r: 2, w: 2.6 });
    for (let i = 0; i < stripes; i++) {
      const [p, q] = [lo(i), lo(i + 1)];
      const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 9];
      pen.shape([p, m, q], awning[i % 2], { r: 5, w: 1.8 });
    }
  }
  // the cornice
  const lip = tier(pen, s, t, w + 10, h, 10, { left: c.top, right: c.left, top: "#fff7ef" }, { r: 3, line: 3.4 });
  lip.ink();
  if (tank) waterTower(pen, pen.at(x + w * 0.42, y + w * 0.46, h + 10), 1);
}

// Brick apartments that step back near the top.
export function stepped(pen, s, t, h, c = C.pink, w = 118) {
  const b = tier(pen, s, t, w, 0, h, c);
  both(b, (on, wide) => pen.windows(on, wide, { from: 16, to: h - 8, across: 4, up: Math.round(h / 30), glass: c.glass, lit: c.lit, size: 0.46, tall: 0.56, ink: 1.5 }));
  b.ink();
  const m = tier(pen, s, t, w * 0.72, h, 54, c);
  both(m, (on, wide) => pen.windows(on, wide, { from: 8, to: 48, across: 3, up: 2, glass: c.glass, lit: c.lit, size: 0.48, tall: 0.56, ink: 1.5 }));
  m.ink();
  const { x, y } = spot(s, t, w * 0.72);
  waterTower(pen, pen.at(x + w * 0.3, y + w * 0.34, h + 54), 0.82);
}

export function tree(pen, s, t, k = 1) {
  const [x, y] = pen.at((t + s) / 2, (t - s) / 2);
  pen.stroke([[x, y], [x + 1, y - 26 * k]], { w: 5.5 * k, taper: 0.9 });
  const blob = [[-19, -30], [-24, -46], [-12, -62], [4, -66], [20, -56], [23, -40], [12, -28], [-4, -25]].map(([a, b]) => [x + a * k, y + b * k]);
  pen.shape(blob, C.leaf, { r: 14, w: 3 });
  pen.stroke([[x - 8 * k, y - 38 * k], [x + 2 * k, y - 34 * k], [x + 11 * k, y - 40 * k]], { w: 2.2, colour: C.leafDark });
}

// A yellow cab. along: the axis it drives on.
export function cab(pen, s, t, k = 1) {
  const { x, y } = spot(s, t, 74 * k, 34 * k);
  const b = pen.box({ x, y, z: 8 * k, w: 74 * k, d: 34 * k, h: 17 * k, left: C.yellow.left, right: C.yellow.right, top: C.yellow.top, r: 7, line: 3.2 });
  b.ink();
  const top = pen.box({ x: x + 16 * k, y: y + 4 * k, z: 25 * k, w: 38 * k, d: 26 * k, h: 15 * k, left: "#dcebff", right: "#b7d0fa", top: C.yellow.left, r: 5, line: 2.8 });
  top.ink();
  pen.stroke([top.onLeft(19 * k, 0), top.onLeft(19 * k, 15 * k)], { w: 2 });
  for (const u of [16, 57]) {
    const [cx, cy] = b.onLeft(u * k, -1 * k);
    pen.oval(cx, cy, 8 * k, 9 * k, INK, { turn: 0.3, w: 1.6 });
    pen.oval(cx - 0.6, cy, 3 * k, 3.6 * k, "#ffffff", { line: false });
  }
  for (let i = 0; i < 7; i++) {
    const p = [b.onLeft((6 + i * 9) * k, 8 * k), b.onLeft((10.5 + i * 9) * k, 8 * k), b.onLeft((10.5 + i * 9) * k, 12 * k), b.onLeft((6 + i * 9) * k, 12 * k)];
    pen.fill(p, INK);
  }
  pen.shape([b.onRight(5 * k, 6 * k), b.onRight(10 * k, 6 * k), b.onRight(10 * k, 12 * k), b.onRight(5 * k, 12 * k)], "#ffffff", { r: 2, w: 1.5 });
  pen.shape([b.onRight(24 * k, 6 * k), b.onRight(29 * k, 6 * k), b.onRight(29 * k, 12 * k), b.onRight(24 * k, 12 * k)], "#ffffff", { r: 2, w: 1.5 });
}

// Otto, drawn with the same pen. x, y: where the feet are. holding: a resume, or nothing.
// coat: a colour that replaces the fur on body and arms. front, hand, hat: drawn over the coat, at the hand, on the head.
export function otto(pen, x, y, k = 1, { holding = true, coat, front, hand, hat } = {}) {
  const fur = "#b07a55";
  const dark = "#8c5a3b";
  const pale = "#ffeeda";
  const P = (a, b) => [x + a * k, y + b * k];
  const oval = (a, b, rx, ry, colour, o = {}) => pen.oval(...P(a, b), rx * k, ry * k, colour, { w: 3, ...o });
  pen.shape([P(20, -14), P(44, -8), P(62, -22), P(66, -38), P(56, -38), P(46, -26), P(24, -30)], dark, { r: 9 * k, w: 3 });
  if (holding) {
    pen.shape([P(30, -112), P(64, -105), P(55, -62), P(21, -69)], "#ffffff", { r: 4, w: 3 });
    for (const [i, long] of [0.8, 0.8, 0.5].entries()) pen.stroke([P(34 - i * 2.4, -100 + i * 11), P(34 - i * 2.4 + 24 * long, -95 + i * 11)], { w: 2.4, colour: C.violet.right, wander: 0.3 });
  }
  const sleeve = coat ?? fur;
  oval(0, -40, 28, 36, sleeve);
  if (!coat) oval(0, -35, 18, 24, pale, { w: 1.8 });
  front?.(P);
  oval(-13, -4, 13, 7, dark);
  oval(13, -4, 13, 7, dark);
  pen.shape([P(-24, -58), P(-34, -42), P(-31, -28), P(-22, -32), P(-18, -50)], sleeve, { r: 7 * k, w: 2.8 });
  hand?.(P);
  pen.shape([P(18, -62), P(34, -76), P(42, -72), P(40, -62), P(26, -46)], sleeve, { r: 7 * k, w: 2.8 });
  if (coat) for (const [a, b] of [[-32, -31], [37, -71]]) oval(a, b, 7.5, 7, fur, { w: 2.6 });
  ottoHead(pen, x, y - 92 * k, k);
  hat?.(P);
}

export function ottoHead(pen, x, y, k = 1) {
  const fur = "#b07a55";
  const pale = "#ffeeda";
  const P = (a, b) => [x + a * k, y + b * k];
  const oval = (a, b, rx, ry, colour, o = {}) => pen.oval(...P(a, b), rx * k, ry * k, colour, { w: 3, ...o });
  oval(-36, -16, 9, 9, fur);
  oval(36, -16, 9, 9, fur);
  oval(0, 0, 43, 30, fur);
  oval(0, 12, 27, 15, pale, { w: 1.6 });
  oval(0, 5, 8, 5, INK, { line: false });
  pen.stroke([P(0, 10), P(0, 15)], { w: 2.2, wander: 0 });
  pen.stroke(Array.from({ length: 9 }, (_, i) => P(-9 + i * 2.25, 15 + 4.2 * Math.sin((Math.PI * i) / 8))), { w: 2.6, wander: 0, taper: 0.8 });
  for (const a of [-18, 18]) {
    oval(a, -6, 12, 12, "#ffffff", { w: 3.6 });
    oval(a + 1, -5, 5.4, 6.4, INK, { line: false });
    oval(a + 3, -7.5, 1.9, 1.9, "#ffffff", { line: false });
  }
  pen.stroke([P(-6, -7), P(0, -9), P(6, -7)], { w: 3 });
  for (const a of [-31, 31]) oval(a, 8, 5, 3, "#f7a596", { line: false });
}
