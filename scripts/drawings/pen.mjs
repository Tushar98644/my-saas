// A pen drawing made in code: solid colours under ink lines that wander a little, like a hand. Scenes are built from
// blocks turned 45 degrees: x runs down to the right, y down to the left, z up.
import sharp from "sharp";

export const INK = "#20242f";

export class Pen {
  constructor({ width, height, origin, unit = 1, seed = 7, line = 4.2 }) {
    Object.assign(this, { width, height, origin, unit, line });
    this.state = seed;
    this.out = [];
  }
  rnd() {
    this.state = (this.state * 16807) % 2147483647;
    return this.state / 2147483647;
  }
  near(n) {
    return (this.rnd() - 0.5) * 2 * n;
  }
  at(x, y, z = 0) {
    const u = this.unit;
    return [this.origin[0] + (x - y) * 0.866 * u, this.origin[1] + (x + y) * 0.5 * u - z * u];
  }

  // Draws something that stands on a point instead of the ground's middle.
  on([x, y], draw) {
    const home = this.origin;
    this.origin = [x, y];
    draw();
    this.origin = home;
  }

  // Points along a path, close together, pushed about by a slow wander.
  wander(points, amount) {
    const path = [];
    const [a, b, c, d] = [this.rnd() * 6, this.rnd() * 6, 0.021 + this.rnd() * 0.012, 0.047 + this.rnd() * 0.02];
    let along = 0;
    for (let i = 0; i + 1 < points.length; i++) {
      const [p, q] = [points[i], points[i + 1]];
      const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const steps = Math.max(1, Math.round(long / 9));
      for (let k = i ? 1 : 0; k <= steps; k++) {
        const t = k / steps;
        const s = along + long * t;
        path.push([
          p[0] + (q[0] - p[0]) * t + amount * (Math.sin(s * c + a) + 0.5 * Math.sin(s * d + b)),
          p[1] + (q[1] - p[1]) * t + amount * (Math.cos(s * c + b) + 0.5 * Math.sin(s * d + a)),
        ]);
      }
      along += long;
    }
    return path;
  }
  // Corners of a closed shape, rounded.
  round(points, r) {
    const n = points.length;
    const path = [];
    for (let i = 0; i < n; i++) {
      const [p, q, o] = [points[(i + n - 1) % n], points[i], points[(i + 1) % n]];
      const toward = (to) => {
        const long = Math.hypot(to[0] - q[0], to[1] - q[1]) || 1;
        const t = Math.min(r, long / 2.2) / long;
        return [q[0] + (to[0] - q[0]) * t, q[1] + (to[1] - q[1]) * t];
      };
      const [s, e] = [toward(p), toward(o)];
      for (let k = 0; k <= 4; k++) {
        const t = k / 4;
        path.push([0, 1].map((c) => (1 - t) ** 2 * s[c] + 2 * t * (1 - t) * q[c] + t * t * e[c]));
      }
    }
    return path;
  }
  fill(points, colour, { r = 0, shift = 0 } = {}) {
    const p = r ? this.round(points, r) : points;
    this.out.push(
      `<path fill="${colour}" d="M${p.map(([x, y]) => `${(x + shift).toFixed(1)} ${(y + shift * 0.6).toFixed(1)}`).join("L")}Z"/>`,
    );
  }
  // One pen stroke: pressed in the middle, lighter at its ends, and a little past the corner when asked.
  stroke(points, { w = this.line, wander = 1.1, over = 0, colour = INK, taper = 0.55 } = {}) {
    let line = points;
    if (over) {
      const past = (p, q) => {
        const long = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
        const t = (over * (0.4 + this.rnd())) / long;
        return [p[0] + (p[0] - q[0]) * t, p[1] + (p[1] - q[1]) * t];
      };
      line = [past(points[0], points[1]), ...points.slice(1, -1), past(points.at(-1), points.at(-2))];
    }
    const path = this.wander(line, wander);
    const n = path.length;
    const [left, right] = [[], []];
    const beat = this.rnd() * 6;
    path.forEach(([x, y], i) => {
      const [p, q] = [path[Math.max(0, i - 1)], path[Math.min(n - 1, i + 1)]];
      const long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const t = n > 1 ? i / (n - 1) : 0;
      const press = taper + (1 - taper) * Math.min(1, Math.sin(Math.PI * t) * 2.4);
      const half = (w / 2) * press * (1 + 0.14 * Math.sin(i * 0.5 + beat));
      const [nx, ny] = [(-(q[1] - p[1]) / long) * half, ((q[0] - p[0]) / long) * half];
      left.push([x + nx, y + ny]);
      right.unshift([x - nx, y - ny]);
    });
    this.fill([...left, ...right], colour);
  }
  outline(points, { r = 0, ...opts } = {}) {
    const p = r ? this.round(points, r) : points;
    this.stroke([...p, p[0]], { taper: 0.9, ...opts });
  }
  shape(points, colour, { r = 0, line = true, ...opts } = {}) {
    this.fill(points, colour, { r });
    if (line) this.outline(points, { r, ...opts });
  }
  oval(cx, cy, rx, ry, colour, { turn = 0, line = true, ...opts } = {}) {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const p = Array.from({ length: 36 }, (_, i) => {
      const a = (i / 36) * Math.PI * 2;
      const [x, y] = [Math.cos(a) * rx, Math.sin(a) * ry];
      return [cx + x * c - y * s, cy + x * s + y * c];
    });
    if (colour) this.fill(p, colour);
    if (line) this.outline(p, { wander: 0.5, ...opts });
  }
  // Short slanted strokes that darken a side, as a pen does.
  hatch(corners, { gap = 13, w = 1.7, from = 0.12, to = 0.9, colour = INK } = {}) {
    const [a, b, c, d] = corners;
    const on = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    const long = Math.hypot(d[0] - a[0], d[1] - a[1]);
    for (let s = gap * 0.6; s < long; s += gap * (0.8 + this.rnd() * 0.5)) {
      const start = from + this.near(0.06);
      const p = on(on(a, d, s / long), on(b, c, s / long), start);
      const up = Math.min(1, s / long + 0.018);
      const q = on(on(a, d, up), on(b, c, up), to + this.near(0.08));
      this.stroke([p, q], { w, wander: 0.6, colour, taper: 0.3 });
    }
  }

  // A block on the ground or on another. x and y are its back corner. Colours: its left face, its right face, its top.
  box({ x, y, z = 0, w, d = w, h, left, right, top, r = 5, line = this.line, inner = line * 0.72 }) {
    const P = (a, b, c) => this.at(x + a, y + b, z + c);
    const L = [P(0, d, 0), P(w, d, 0), P(w, d, h), P(0, d, h)];
    const R = [P(w, d, 0), P(w, 0, 0), P(w, 0, h), P(w, d, h)];
    const T = [P(0, 0, h), P(w, 0, h), P(w, d, h), P(0, d, h)];
    this.fill([P(0, d, 0), P(w, d, 0), P(w, 0, 0), P(w, 0, h), P(0, 0, h), P(0, d, h)], left, { r });
    this.fill(R, right, { r: 1 });
    this.fill(T, top, { r: 1 });
    return {
      // Where a point on a face lands: across from its left edge, then up.
      onLeft: (u, v) => P(u, d, v),
      onRight: (u, v) => P(w, d - u, v),
      onTop: (u, v) => P(u, v, h),
      L, R, T, w, d, h,
      ink: () => {
        this.outline([P(0, d, 0), P(w, d, 0), P(w, 0, 0), P(w, 0, h), P(0, 0, h), P(0, d, h)], { r, w: line });
        this.stroke([P(w, d, 0), P(w, d, h)], { w: inner });
        this.stroke([P(0, d, h), P(w, d, h), P(w, 0, h)], { w: inner });
      },
    };
  }
  // Rows of windows on a face. on: the face, wide: how wide it is, up from and to, how many across and up.
  windows(on, wide, { from, to, across, up, size = 0.56, tall = 0.6, glass, lit, ink = 1.6, side = 0.1, odds = 0.2 }) {
    const step = (wide * (1 - side * 2)) / across;
    const rise = (to - from) / up;
    for (let j = 0; j < up; j++)
      for (let i = 0; i < across; i++) {
        const u = wide * side + step * (i + 0.5);
        const v = from + rise * (j + 0.5);
        const [a, b] = [(step * size) / 2, (rise * tall) / 2];
        const p = [on(u - a, v - b), on(u + a, v - b), on(u + a, v + b), on(u - a, v + b)];
        this.fill(p, lit && this.rnd() < odds ? lit : glass, { r: 3 });
        if (ink) this.outline(p, { r: 3, w: ink, wander: 0.4 });
      }
  }
  band(on, wide, v, high, colour, { from = 0, line = 1.8 } = {}) {
    const p = [on(from, v), on(wide - from, v), on(wide - from, v + high), on(from, v + high)];
    this.fill(p, colour);
    if (line) {
      this.stroke([p[0], p[1]], { w: line, wander: 0.5 });
      this.stroke([p[3], p[2]], { w: line, wander: 0.5 });
    }
  }
  svg() {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.width}" height="${this.height}" viewBox="0 0 ${this.width} ${this.height}">${this.out.join("")}</svg>`;
  }
  // on: [wide, high] of a sheet to stand the drawing on, in the middle of its foot, so a set keeps one scale.
  async save(file, wide, { on } = {}) {
    const art = sharp(Buffer.from(this.svg()), { density: 144 });
    let { data, info } = await art.trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
    if (on) {
      const [w, h] = on.map((side) => side * 2);
      if (info.width > w || info.height > h) throw new Error(`${file}: ${info.width}x${info.height} is over ${w}x${h}`);
      const left = Math.floor((w - info.width) / 2);
      data = await sharp(data).extend({ top: h - info.height, left, right: w - info.width - left, background: "#ffffff00" }).png().toBuffer();
      info = { width: w };
    }
    const done = await sharp(data)
      .resize(Math.min(wide, info.width))
      .webp({ quality: 80, alphaQuality: 80, effort: 6 })
      .toFile(file);
    console.log(file, `${done.width}x${done.height}`, `${Math.round(done.size / 1024)} KB`);
  }
}
