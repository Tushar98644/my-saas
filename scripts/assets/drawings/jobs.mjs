// The Jobs page: Otto dressed for four kinds of work, two on each side of the title.
// node scripts/assets/drawings/jobs.mjs [folder]
import { C, otto } from "./buildings.mjs";
import { INK, Pen } from "./pen.mjs";
import { block } from "./props.mjs";

// How big Otto stands.
const K = 1.36;
const folder = process.argv[2] ?? "public/board";
const sheet = (seed) => new Pen({ width: 760, height: 900, origin: [380, 560], seed, line: 4.6 });
// A crate to stand on.
const crate = (pen, x, y, h, c) => {
  const b = block(pen, { x: x - 58, y: y - 58, w: 116, h, r: 9 }, c);
  b.ink();
  return pen.at(x + 4, y + 4, h);
};

const builder = (pen) => ({
  holding: false,
  coat: "#ffffff",
  front: (P) => {
    pen.shape([P(-22, -66), P(-7, -70), P(-5, -8), P(-20, -12), P(-28, -34)], C.coral.left, { r: 6, w: 2.8 });
    pen.shape([P(22, -66), P(7, -70), P(5, -8), P(20, -12), P(28, -34)], C.coral.left, { r: 6, w: 2.8 });
    for (const s of [-1, 1]) pen.fill([P(s * 6, -36), P(s * 27, -38), P(s * 27, -30), P(s * 6, -28)], C.yellow.top);
  },
  hand: (P) => {
    pen.stroke([P(38, -52), P(48, -112)], { w: 11, wander: 0, taper: 1 });
    pen.stroke([P(38.4, -54), P(47.6, -110)], { w: 5, wander: 0, taper: 1, colour: C.yellow.right });
    pen.shape([P(30, -126), P(62, -120), P(66, -112), P(62, -104), P(28, -110)], C.white.right, { r: 4, w: 3.6 });
  },
  hat: (P) => {
    const dome = Array.from({ length: 19 }, (_, i) => P(-35 * Math.cos((Math.PI * i) / 18), -110 - 31 * Math.sin((Math.PI * i) / 18)));
    pen.shape(dome, C.yellow.left, { r: 0, w: 4 });
    pen.shape([P(-8, -139), P(8, -139), P(9, -111), P(-9, -111)], C.yellow.top, { r: 4, w: 3 });
    pen.shape([P(-47, -113), P(47, -113), P(45, -105), P(-45, -105)], C.yellow.left, { r: 5, w: 4 });
  },
});
const chef = (pen) => ({
  holding: false,
  coat: "#ffffff",
  front: (P) => {
    pen.shape([P(-9, -66), P(0, -58), P(9, -66), P(6, -50), P(-6, -50)], C.coral.left, { r: 3, w: 2.8 });
    for (const b of [-40, -28, -16]) for (const a of [-7, 7]) pen.oval(...P(a, b), 2.6 * K, 2.6 * K, INK, { line: false });
  },
  hand: (P) => {
    pen.stroke([P(38, -70), P(58, -90)], { w: 10, wander: 0, taper: 1 });
    pen.oval(...P(78, -104), 30 * K, 12 * K, "#56607c", { w: 4 });
    pen.oval(...P(77, -107), 17 * K, 7 * K, "#ffffff", { w: 2.6 });
    pen.oval(...P(78, -109), 6.5 * K, 4 * K, C.yellow.left, { w: 2.2 });
  },
  hat: (P) => {
    pen.shape([P(-27, -128), P(-44, -138), P(-40, -160), P(-20, -164), P(0, -174), P(20, -164), P(40, -160), P(44, -138), P(27, -128)], "#ffffff", { r: 17, w: 4 });
    pen.shape([P(-29, -134), P(29, -134), P(31, -110), P(-31, -110)], "#ffffff", { r: 5, w: 4 });
    for (const a of [-11, 11]) pen.stroke([P(a, -140), P(a * 1.1, -154)], { w: 2.4, wander: 0.2 });
  },
});
const nurse = (pen) => ({
  holding: false,
  coat: C.sky.left,
  front: (P) => {
    pen.fill([P(-9, -68), P(9, -68), P(0, -52)], "#ffeeda");
    pen.stroke([P(-9, -68), P(0, -52), P(9, -68)], { w: 2.8, wander: 0 });
    pen.stroke([P(-15, -66), P(-13, -44), P(-4, -34), P(6, -40), P(9, -50)], { w: 3.6, wander: 0, colour: C.violet.right });
    pen.oval(...P(-4, -30), 6 * K, 6 * K, "#ffffff", { w: 2.8 });
  },
  hand: (P) => {
    pen.shape([P(30, -124), P(72, -116), P(62, -58), P(20, -66)], C.coral.left, { r: 5, w: 3.8 });
    pen.shape([P(34, -115), P(66, -109), P(58, -65), P(26, -71)], "#ffffff", { r: 3, w: 2.4 });
    for (const [i, long] of [22, 22, 14].entries()) pen.stroke([P(37 - i * 2, -102 + i * 11), P(37 - i * 2 + long, -98 + i * 11)], { w: 3, wander: 0, colour: "#9fb0e6" });
    pen.shape([P(43, -128), P(59, -125), P(57, -115), P(41, -118)], C.yellow.left, { r: 3, w: 3 });
  },
  hat: (P) => {
    pen.shape([P(-30, -112), P(-25, -136), P(25, -136), P(30, -112), P(0, -118)], "#ffffff", { r: 7, w: 4 });
    pen.fill([P(-3, -134), P(3, -134), P(3, -119), P(-3, -119)], C.coral.right);
    pen.fill([P(-8, -130), P(8, -130), P(8, -123), P(-8, -123)], C.coral.right);
  },
});
const coder = (pen) => ({
  holding: false,
  coat: C.violet.left,
  front: (P) => {
    pen.stroke([P(-7, -66), P(-8, -50)], { w: 2.8, wander: 0, colour: "#ffffff" });
    pen.stroke([P(7, -66), P(8, -50)], { w: 2.8, wander: 0, colour: "#ffffff" });
    pen.shape([P(-16, -32), P(16, -32), P(13, -16), P(-13, -16)], C.violet.right, { r: 5, w: 2.6 });
  },
  hand: (P) => {
    pen.shape([P(32, -120), P(88, -110), P(80, -68), P(24, -78)], "#56607c", { r: 5, w: 3.8 });
    pen.shape([P(37, -113), P(82, -105), P(75, -75), P(30, -83)], "#dcebff", { r: 3, w: 2 });
    for (const [i, [a, long, colour]] of [[0, 18, C.violet.right], [6, 22, C.coral.right], [6, 12, "#7f93d6"]].entries()) pen.stroke([P(41 + a - i * 2, -104 + i * 9), P(41 + a - i * 2 + long, -101 + i * 9)], { w: 3.4, wander: 0, colour });
    pen.shape([P(24, -78), P(80, -68), P(68, -56), P(14, -66)], C.white.right, { r: 4, w: 3.6 });
  },
  hat: (P) => {
    pen.stroke(Array.from({ length: 15 }, (_, i) => P(-45 * Math.cos((Math.PI * i) / 14), -100 - 37 * Math.sin((Math.PI * i) / 14))), { w: 9.5, wander: 0, taper: 1 });
    pen.stroke(Array.from({ length: 15 }, (_, i) => P(-45 * Math.cos((Math.PI * i) / 14), -100 - 37 * Math.sin((Math.PI * i) / 14))), { w: 3.6, wander: 0, taper: 1, colour: C.coral.left });
    for (const a of [-45, 45]) pen.oval(...P(a, -92), 8.5 * K, 13 * K, C.coral.left, { w: 3.8 });
  },
});

for (const [name, seed, far, near, colours] of [
  ["jobs-left", 9, builder, chef, [C.violet, C.pink]],
  ["jobs-right", 14, nurse, coder, [C.coral, C.yellow]],
]) {
  const pen = sheet(seed);
  const side = name === "jobs-left" ? 1 : -1;
  // the one behind stands higher and further out
  const a = crate(pen, -30 - 62 * side, -30 + 62 * side, 84, colours[0]);
  otto(pen, ...a, K, far(pen));
  const b = crate(pen, 64 + 30 * side, 64 - 30 * side, 26, colours[1]);
  otto(pen, ...b, K, near(pen));
  await pen.save(`${folder}/${name}.webp`, 480);
}
