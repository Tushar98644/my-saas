// Things on a desk, drawn with the pen: pages, pencils, envelopes, a lens.
import { C } from "./buildings.mjs";
import { INK } from "./pen.mjs";

export const PAPER = { left: "#ffffff", right: C.white.right, top: "#f2f5ff" };
export const GREY = "#c3cdee";

export const lineOn = (pen, on, u, v, long, colour = GREY, high = 8) =>
  pen.fill([on(u, v), on(u + long, v), on(u + long, v + high), on(u, v + high)], colour, { r: 4 });
export const tick = (pen, x, y, k = 1, colour = C.violet.right) => {
  pen.oval(x, y, 24 * k, 24 * k, colour, { w: 4 });
  pen.stroke([[x - 11 * k, y + 1 * k], [x - 3 * k, y + 9 * k], [x + 12 * k, y - 9 * k]], { w: 6.4 * k, colour: "#ffffff", wander: 0, taper: 0.95 });
};
export const block = (pen, o, c) => pen.box({ left: c.left, right: c.right, top: c.top, r: 8, ...o });
// A page on its edge, centred, with its head line. Returns the face to write on.
export function page(pen, { x = -50, y = -6, w = 100, h = 128, c = PAPER, head = C.violet.right, rows = 4, z = 0 } = {}) {
  const b = block(pen, { x, y, z, w, d: 13, h }, c);
  if (head) lineOn(pen, b.onLeft, 14, h - 26, w * 0.46, head, 11);
  for (let i = 0; i < rows; i++) lineOn(pen, b.onLeft, 14, h - 48 - i * 19, (w - 28) * [1, 0.82, 0.94, 0.6][i % 4]);
  b.ink();
  return b;
}
export function pencil(pen, [x0, y0], [x1, y1], r = 11, c = C.yellow) {
  const long = Math.hypot(x1 - x0, y1 - y0);
  const [ux, uy] = [(x1 - x0) / long, (y1 - y0) / long];
  const P = (a, b) => [x0 + ux * a - uy * b, y0 + uy * a + ux * b];
  const body = long - r * 2.6;
  pen.fill([P(0, -r), P(body, -r), P(body, r), P(0, r)], c.left, { r: 3 });
  pen.fill([P(0, r * 0.3), P(body, r * 0.3), P(body, r), P(0, r)], c.right);
  pen.fill([P(0, -r), P(15, -r), P(15, r), P(0, r)], C.pink.right, { r: 4 });
  pen.fill([P(15, -r), P(24, -r), P(24, r), P(15, r)], PAPER.right);
  pen.fill([P(body, -r), P(long, 0), P(body, r)], "#fff0dc");
  pen.fill([P(long - r, -r * 0.4), P(long, 0), P(long - r, r * 0.4)], INK, { r: 1 });
  for (const a of [15, 24, body]) pen.stroke([P(a, -r), P(a, r)], { w: 3, wander: 0.2 });
  pen.stroke([P(24, r * 0.3), P(body, r * 0.3)], { w: 2.2, wander: 0.2 });
  pen.outline([P(0, -r), P(body, -r), P(long, 0), P(body, r), P(0, r)], { r: 4, w: 4.4 });
}
export function lens(pen, x, y, r) {
  pen.stroke([[x + r * 0.72, y + r * 0.72], [x + r * 1.75, y + r * 1.75]], { w: 15, wander: 0, taper: 0.95 });
  pen.stroke([[x + r * 0.95, y + r * 0.95], [x + r * 1.7, y + r * 1.7]], { w: 7, wander: 0, taper: 0.95, colour: C.coral.left });
  pen.oval(x, y, r, r, "#d3e4ff", { w: 6 });
  pen.stroke([[x - r * 0.5, y - r * 0.1], [x - r * 0.1, y - r * 0.5]], { w: 5, colour: "#ffffff", wander: 0 });
}
export function envelope(pen, { x, y, z = 0, w = 124, h = 78, c }) {
  const b = block(pen, { x, y, z, w, d: 13, h }, c);
  pen.stroke([b.onLeft(5, h - 5), b.onLeft(w / 2, h * 0.42), b.onLeft(w - 5, h - 5)], { w: 3.6, wander: 0.3 });
  pen.stroke([b.onLeft(5, 6), b.onLeft(w * 0.36, h * 0.54)], { w: 2.6, wander: 0.3 });
  pen.stroke([b.onLeft(w - 5, 6), b.onLeft(w * 0.64, h * 0.54)], { w: 2.6, wander: 0.3 });
  b.ink();
  return b;
}
