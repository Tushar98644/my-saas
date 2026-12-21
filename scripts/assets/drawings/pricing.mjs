// The Pricing page: three calendars for two weeks, a month and three months. node scripts/assets/drawings/pricing.mjs [out.webp]
import { C, otto } from "./buildings.mjs";
import { Pen } from "./pen.mjs";
import { GREY, block, tick } from "./props.mjs";

const pen = new Pen({ width: 1700, height: 1300, origin: [840, 720], seed: 17, line: 5 });

// A calendar standing on its edge: a coloured head with two rings, then a square for each day.
function calendar(x, y, { w, h, weeks, head, on = 0 }) {
  const b = block(
    pen,
    { x, y, w, d: 26, h, r: 7 },
    { left: "#ffffff", right: C.white.right, top: C.white.top },
  );
  pen.shape([b.onLeft(0, h - 44), b.onLeft(w, h - 44), b.onLeft(w, h), b.onLeft(0, h)], head.left, {
    r: 5,
    w: 4,
  });
  pen.fill(
    [b.onRight(0, h - 44), b.onRight(26, h - 44), b.onRight(26, h), b.onRight(0, h)],
    head.right,
  );
  const [gap, side] = [5, 16];
  const day = (w - side * 2 - gap * 6) / 7;
  const rise = (h - 44 - 24 - gap * (weeks - 1)) / weeks;
  for (let j = 0; j < weeks; j++)
    for (let i = 0; i < 7; i++) {
      const [u, v] = [side + i * (day + gap), h - 56 - rise - j * (rise + gap)];
      pen.fill(
        [b.onLeft(u, v), b.onLeft(u + day, v), b.onLeft(u + day, v + rise), b.onLeft(u, v + rise)],
        j * 7 + i < on ? head.left : GREY,
        { r: 3 },
      );
    }
  b.ink();
  for (const u of [w * 0.24, w * 0.76]) {
    const [cx, cy] = b.onLeft(u, h);
    pen.stroke(
      [
        [cx, cy + 16],
        [cx, cy - 18],
      ],
      { w: 11, wander: 0, taper: 1 },
    );
    pen.stroke(
      [
        [cx, cy + 13],
        [cx, cy - 15],
      ],
      { w: 5, wander: 0, taper: 1, colour: "#ffffff" },
    );
  }
  return b;
}

const floor = block(
  pen,
  { x: -300, y: -190, w: 560, d: 420, h: 14, r: 12 },
  { left: "#dfe5f5", right: "#cdd6ee", top: "#f4f6fb" },
);
floor.ink();
pen.on(pen.at(0, 0, 14), () => {
  calendar(-30, -150, { w: 250, h: 336, weeks: 12, head: C.violet, on: 84 });
  const month = calendar(-150, -22, { w: 224, h: 214, weeks: 4, head: C.coral, on: 28 });
  tick(pen, ...month.onLeft(206, 26), 1.05);
  calendar(-232, 108, { w: 196, h: 132, weeks: 2, head: C.yellow, on: 14 });
});
otto(pen, ...pen.at(188, 122, 14), 1.62);
await pen.save(process.argv[2] ?? "public/board/pricing.webp", 920);
