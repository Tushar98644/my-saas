// My jobs: a board of applications moving along, one card at a time. node scripts/assets/drawings/my-jobs.mjs [out.webp]
import { C, otto } from "./buildings.mjs";
import { Pen } from "./pen.mjs";
import { block, envelope, lineOn, tick } from "./props.mjs";

const pen = new Pen({ width: 1700, height: 1300, origin: [800, 700], seed: 23, line: 5 });
const [X, Y, W, H, Z] = [-230, -40, 384, 196, 30];

// Two feet, then the board with its frame.
for (const u of [44, W - 74]) {
  const foot = block(pen, { x: X + u, y: Y - 46, w: 30, d: 112, h: 18, r: 4 }, C.yellow);
  foot.ink();
  const leg = block(pen, { x: X + u + 4, y: Y - 2, z: 14, w: 22, d: 16, h: 34, r: 3 }, C.yellow);
  leg.ink();
}
const board = block(pen, { x: X, y: Y, z: Z, w: W, d: 22, h: H, r: 8 }, C.white);
const on = board.onLeft;

// Four stages, each with its own colour, and fewer cards the further along they are.
const stages = [
  [C.sky, 2],
  [C.violet, 2],
  [C.yellow, 2],
  [C.pink, 1],
];
const wide = (W - 40) / 4;
stages.forEach(([paint, cards], i) => {
  const u = 20 + i * wide;
  pen.shape(
    [on(u + 6, H - 40), on(u + wide - 8, H - 40), on(u + wide - 8, H - 20), on(u + 6, H - 20)],
    paint.right,
    { r: 6, w: 3.2 },
  );
  for (let j = 0; j < cards; j++) {
    const top = H - 50 - j * 56;
    pen.shape(
      [on(u + 8, top - 45), on(u + wide - 10, top - 45), on(u + wide - 10, top), on(u + 8, top)],
      paint.top,
      { r: 7, w: 3.4 },
    );
    lineOn(pen, on, u + 18, top - 19, 46 - (j % 2) * 12, paint.right, 8);
    lineOn(pen, on, u + 18, top - 34, 32 + (j % 2) * 12, "#ffffff", 7);
  }
  if (i) pen.stroke([on(u, 16), on(u, H - 18)], { w: 2, colour: "#b4bfe4", wander: 0.3 });
});
board.ink();
// The offer: one card with its tick.
tick(pen, ...on(20 + wide * 4 - 12, H - 56), 0.9);

// On the floor: a letter on its way, and Otto with the next card.
envelope(pen, { x: -250, y: 78, z: 0, w: 112, h: 70, c: C.coral });
otto(pen, ...pen.at(216, -22), 1.3);
await pen.save(process.argv[2] ?? "public/board/my-jobs.webp", 920);
