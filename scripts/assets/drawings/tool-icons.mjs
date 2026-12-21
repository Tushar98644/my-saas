// One small pen drawing for each free tool on the Tools page. node scripts/assets/drawings/tool-icons.mjs [folder]
import { mkdirSync } from "node:fs";
import { C, ottoHead, slim } from "./buildings.mjs";
import { INK, Pen } from "./pen.mjs";
import { GREY, PAPER, block, envelope, lens, lineOn, page, pencil, tick } from "./props.mjs";

const folder = process.argv[2] ?? "public/board/tools";
mkdirSync(folder, { recursive: true });

const ICONS = {
  "resume-checker": (pen) => {
    const b = page(pen);
    tick(pen, ...b.onLeft(94, 18));
  },
  "line-checker": (pen) => {
    const b = page(pen, { rows: 0 });
    for (const [i, long] of [72, 60, 72].entries()) {
      const v = 84 - i * 25;
      if (i === 1)
        pen.fill(
          [b.onLeft(9, v - 6), b.onLeft(84, v - 6), b.onLeft(84, v + 14), b.onLeft(9, v + 14)],
          C.yellow.left,
          { r: 5 },
        );
      lineOn(pen, b.onLeft, 14, v, long, i === 1 ? INK : GREY);
    }
    pen.stroke(
      Array.from({ length: 17 }, (_, i) => b.onLeft(12 + i * 4.4, 46 + (i % 2 ? 4 : -1))),
      { w: 4, colour: C.coral.right, wander: 0, taper: 0.9 },
    );
  },
  "ai-check": (pen) => {
    const b = block(pen, { x: -46, y: -42, z: 18, w: 92, d: 84, h: 84, r: 16 }, C.sky);
    pen.shape([b.onLeft(14, 22), b.onLeft(78, 22), b.onLeft(78, 66), b.onLeft(14, 66)], "#ffffff", {
      r: 12,
      w: 3.4,
    });
    for (const u of [32, 60]) pen.oval(...b.onLeft(u, 48), 7, 8.5, INK, { line: false });
    pen.stroke([b.onLeft(36, 32), b.onLeft(46, 29), b.onLeft(56, 32)], { w: 3.6, wander: 0 });
    pen.oval(...b.onRight(42, 42), 12, 15, C.coral.left, { w: 3.6 });
    b.ink();
    const top = b.onTop(46, 42);
    pen.stroke([top, [top[0], top[1] - 34]], { w: 4.4, wander: 0.2 });
    pen.oval(top[0], top[1] - 40, 10, 10, C.yellow.left, { w: 4 });
  },
  "resume-builder": (pen) => {
    page(pen, { x: -62, rows: 3 });
    pencil(pen, pen.at(64, -40, 116), pen.at(14, 22, 26), 12);
  },
  "resume-templates": (pen) => {
    page(pen, { x: -52, y: -46, c: C.coral, head: "#ffffff", rows: 0, h: 106, w: 80 });
    page(pen, { x: -40, y: -14, c: C.yellow, head: "#ffffff", rows: 0, h: 106, w: 80 });
    page(pen, { x: -28, y: 18, h: 106, w: 80, rows: 3 });
  },
  "resume-examples": (pen) => {
    const back = block(pen, { x: -58, y: -24, w: 116, d: 10, h: 96 }, C.violet);
    back.ink();
    page(pen, { x: -44, y: -8, w: 88, h: 118, rows: 2 });
    const front = block(pen, { x: -58, y: 12, w: 116, d: 12, h: 72 }, C.violet);
    lineOn(pen, front.onLeft, 30, 30, 56, "#ffffff", 15);
    front.ink();
  },
  "job-match": (pen) => {
    const b = block(pen, { x: -54, y: -8, w: 108, d: 16, h: 134 }, C.coral);
    const on = b.onLeft;
    pen.shape([on(10, 8), on(98, 8), on(98, 116), on(10, 116)], "#ffffff", { r: 6, w: 3 });
    for (const [i, has] of [true, true, false].entries()) {
      const v = 88 - i * 30;
      const [x, y] = on(27, v + 4);
      pen.oval(x, y, 10, 11, has ? C.violet.left : "#ffffff", { w: 3 });
      if (has)
        pen.stroke(
          [
            [x - 4, y],
            [x - 1, y + 4],
            [x + 5, y - 4],
          ],
          { w: 3.4, colour: "#ffffff", wander: 0, taper: 0.95 },
        );
      lineOn(pen, on, 46, v, [40, 30, 40][i], GREY, 9);
    }
    b.ink();
    pen.shape([on(34, 120), on(74, 120), on(74, 142), on(34, 142)], C.yellow.left, { r: 6, w: 4 });
  },
  "scam-check": (pen) => {
    const b = envelope(pen, { x: -62, y: -6, c: C.yellow, w: 124, h: 78 });
    const [x, y] = b.onLeft(60, 92);
    const bend = Array.from({ length: 11 }, (_, i) => [
      x - 3 + 19 * Math.cos((Math.PI * i) / 10),
      y + 12 + 21 * Math.sin((Math.PI * i) / 10),
    ]);
    pen.stroke([[x + 16, y - 50], ...bend, [x - 22, y - 8]], { w: 7, wander: 0, taper: 0.95 });
    pen.stroke(
      [
        [x - 22, y - 8],
        [x - 10, y + 6],
      ],
      { w: 5.4, wander: 0, taper: 0.8 },
    );
    pen.oval(x + 16, y - 56, 10, 10, C.coral.left, { w: 4.4 });
  },
  "job-post-checker": (pen) => {
    page(pen, { x: -66, c: C.yellow, head: "#ffffff", rows: 0 });
    const on = (u, v) => pen.at(-66 + u, 7, v);
    for (let i = 0; i < 3; i++) lineOn(pen, on, 14, 78 - i * 20, 64, "#fff3cf");
    lens(pen, ...pen.at(24, 14, 66), 33);
  },
  "who-is-hiring": (pen) => {
    slim(pen, 40, -40, 102, C.sky, { w: 54, across: 2, up: 4 });
    slim(pen, -42, -14, 68, C.coral, { w: 56, across: 2, up: 2 });
    const [x, y] = pen.at(48, 18);
    pen.shape(
      [
        [x - 30, y - 50],
        [x + 32, y - 50],
        [x + 32, y - 14],
        [x - 30, y - 14],
      ],
      "#ffffff",
      { r: 7, w: 4 },
    );
    pen.stroke(
      [
        [x, y - 14],
        [x, y + 14],
      ],
      { w: 5, wander: 0 },
    );
    pen.fill(
      [
        [x - 18, y - 41],
        [x + 20, y - 41],
        [x + 20, y - 34],
        [x - 18, y - 34],
      ],
      C.violet.right,
      { r: 3 },
    );
    pen.fill(
      [
        [x - 18, y - 29],
        [x + 8, y - 29],
        [x + 8, y - 22],
        [x - 18, y - 22],
      ],
      GREY,
      { r: 3 },
    );
  },
  salaries: (pen) => {
    for (const [i, c] of [C.pink, C.sky, C.violet].entries()) {
      const b = block(pen, { x: -72 + i * 50, y: -16, w: 40, d: 40, h: 46 + i * 44 }, c);
      pen.windows(b.onLeft, 40, {
        from: 8,
        to: 40 + i * 44,
        across: 2,
        up: 1 + i,
        size: 0.5,
        tall: 0.56,
        glass: c.glass,
        ink: 2,
      });
      b.ink();
    }
  },
  "salary-calculator": (pen) => {
    const b = block(pen, { x: -48, y: -16, w: 96, d: 30, h: 130 }, C.violet);
    const on = b.onLeft;
    pen.shape([on(11, 96), on(85, 96), on(85, 120), on(11, 120)], "#dcebff", { r: 6, w: 3 });
    for (const u of [56, 70])
      pen.stroke([on(u, 102), on(u, 114)], { w: 4, wander: 0, taper: 0.95 });
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 3; i++)
        pen.shape(
          [
            on(12 + i * 26, 12 + j * 27),
            on(32 + i * 26, 12 + j * 27),
            on(32 + i * 26, 31 + j * 27),
            on(12 + i * 26, 31 + j * 27),
          ],
          i === 2 ? (j ? C.yellow.left : C.coral.left) : "#ffffff",
          { r: 6, w: 3 },
        );
    b.ink();
  },
  "in-hand-salary": (pen) => {
    let b;
    for (const [i, c] of [C.violet, C.coral, C.yellow].entries()) {
      b = block(pen, { x: -68 + (i % 2) * 5, y: -44, z: i * 25, w: 132, d: 82, h: 18 }, c);
      b.ink();
    }
    const on = b.onTop;
    pen.shape([on(10, 10), on(122, 10), on(122, 72), on(10, 72)], "#fff6da", { r: 8, w: 2.6 });
    const [x, y] = on(66, 41);
    pen.oval(x, y, 30, 19, "#ffffff", { w: 3 });
    const R = (p) => p.map(([u, v]) => [x + u, y + v]);
    for (const p of [
      [
        [-10, -12],
        [11, -12],
      ],
      [
        [-10, -5],
        [11, -5],
      ],
      [
        [-9, -12],
        [0, -12],
        [4, -8],
        [4, -5],
        [0, 1],
        [-9, 1],
        [5, 13],
      ],
    ])
      pen.stroke(R(p), { w: 3.6, wander: 0, taper: 1 });
  },
  // The same notes with no currency's sign, for Brazil, Spain and Mexico.
  "net-pay": (pen) => {
    let b;
    for (const [i, c] of [C.violet, C.coral, C.yellow].entries()) {
      b = block(pen, { x: -68 + (i % 2) * 5, y: -44, z: i * 25, w: 132, d: 82, h: 18 }, c);
      b.ink();
    }
    const on = b.onTop;
    pen.shape([on(10, 10), on(122, 10), on(122, 72), on(10, 72)], "#fff6da", { r: 8, w: 2.6 });
    const [x, y] = on(66, 41);
    pen.oval(x, y, 30, 19, "#ffffff", { w: 3 });
    pen.oval(x, y, 17, 10.5, C.yellow.left, { w: 3 });
  },
  extension: (pen) => {
    const b = block(pen, { x: -72, y: -8, w: 144, d: 14, h: 114 }, PAPER);
    const on = b.onLeft;
    pen.fill([on(0, 90), on(144, 90), on(144, 114), on(0, 114)], C.violet.left);
    pen.stroke([on(0, 90), on(144, 90)], { w: 3.4 });
    for (const [i, colour] of [C.coral.left, C.yellow.left, "#ffffff"].entries())
      pen.oval(...on(14 + i * 15, 102), 5, 5.5, colour, { w: 2.4 });
    for (let i = 0; i < 3; i++) lineOn(pen, on, 12, 68 - i * 20, [48, 40, 44][i]);
    b.ink();
    ottoHead(pen, ...on(104, 34), 1.06);
  },
  "application-tracker": (pen) => {
    const b = block(pen, { x: -74, y: -8, w: 148, d: 14, h: 112 }, C.sky);
    const on = b.onLeft;
    const card = (u, v, colour) =>
      pen.shape([on(u, v), on(u + 36, v), on(u + 36, v + 22), on(u, v + 22)], colour, {
        r: 5,
        w: 2.8,
      });
    for (const [i, cards] of [
      ["#ffffff", C.pink.left, "#ffffff"],
      [C.yellow.left, "#ffffff"],
      [C.violet.left],
    ].entries()) {
      lineOn(pen, on, 11 + i * 45, 94, 26, "#ffffff", 8);
      cards.forEach((colour, j) => card(10 + i * 45, 66 - j * 28, colour));
    }
    b.ink();
  },
  "interview-emails": (pen) => {
    const back = block(pen, { x: -62, y: -10, w: 124, d: 6, h: 76 }, C.violet);
    back.ink();
    pen.shape([pen.at(-62, 4, 74), pen.at(0, 4, 128), pen.at(62, 4, 74)], C.violet.top, {
      r: 6,
      w: 4.2,
    });
    page(pen, { x: -46, y: -2, w: 92, h: 104, rows: 3, z: 12 });
    const b = block(pen, { x: -62, y: 10, w: 124, d: 8, h: 62 }, C.violet);
    pen.stroke([b.onLeft(4, 58), b.onLeft(62, 22), b.onLeft(120, 58)], { w: 3.4, wander: 0.2 });
    b.ink();
  },
  "ai-apps": (pen) => {
    const bubble = (o, c, dots) => {
      const b = block(pen, { d: 15, r: 18, ...o }, c);
      b.ink();
      const tail = o.tail;
      pen.fill([b.onLeft(tail, 3), b.onLeft(tail + 22, 3), b.onLeft(tail + 2, -22)], c.left);
      pen.stroke([b.onLeft(tail, 1), b.onLeft(tail + 2, -22), b.onLeft(tail + 22, 1)], {
        w: 4.2,
        wander: 0.2,
      });
      dots(b.onLeft);
    };
    bubble({ x: -78, y: -40, z: 66, w: 108, h: 60, tail: 16 }, C.coral, (on) => {
      lineOn(pen, on, 16, 34, 72, "#ffffff", 9);
      lineOn(pen, on, 16, 15, 46, "#ffffff", 9);
    });
    bubble({ x: -26, y: 10, z: 24, w: 104, h: 58, tail: 62 }, C.violet, (on) => {
      for (const u of [30, 52, 74]) pen.oval(...on(u, 29), 6.5, 7.5, "#ffffff", { line: false });
    });
  },
  "resignation-letter": (pen) => {
    const b = block(pen, { x: -58, y: -44, w: 116, d: 88, h: 70 }, { ...C.yellow, top: "#e3a32c" });
    const stem = pen.at(-18, -12, 62);
    for (const [u, v] of [
      [-27, -50],
      [0, -66],
      [27, -48],
    ]) {
      pen.stroke([stem, [stem[0] + u * 0.6, stem[1] + v * 0.6]], {
        w: 4.4,
        colour: C.violet.right,
      });
      pen.oval(stem[0] + u, stem[1] + v, 14, 22, C.violet.left, { turn: u * 0.022, w: 4 });
    }
    page(pen, { x: -2, y: -14, w: 48, h: 62, z: 44, rows: 1, head: C.coral.right });
    // the two near walls again, over what stands inside
    pen.fill(b.L, C.yellow.left);
    pen.fill(b.R, C.yellow.right);
    pen.shape(
      [b.onLeft(40, 34), b.onLeft(76, 34), b.onLeft(76, 47), b.onLeft(40, 47)],
      C.yellow.glass,
      { r: 6, w: 3.4 },
    );
    pen.stroke([b.L[0], b.L[1], b.R[1]], { w: 5 });
    pen.stroke([b.L[0], b.L[3], b.L[2], b.R[2], b.R[1]], { w: 4.4 });
    pen.stroke([b.L[1], b.L[2]], { w: 3.6 });
    pen.stroke([b.L[3], b.T[0], b.R[2]], { w: 4 });
  },
  "two-weeks-notice": (pen) => {
    const b = block(pen, { x: -58, y: -8, w: 116, d: 16, h: 118 }, PAPER);
    const on = b.onLeft;
    pen.fill([on(0, 88), on(116, 88), on(116, 118), on(0, 118)], C.coral.left);
    pen.stroke([on(0, 88), on(116, 88)], { w: 3.6 });
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 5; i++) {
        const last = j === 2 && i === 3;
        pen.fill(
          [
            on(12 + i * 20, 62 - j * 24),
            on(24 + i * 20, 62 - j * 24),
            on(24 + i * 20, 76 - j * 24),
            on(12 + i * 20, 76 - j * 24),
          ],
          last ? C.coral.right : GREY,
          { r: 4 },
        );
      }
    const [x, y] = on(78, 21);
    pen.oval(x, y, 16, 17, null, { w: 4.4, colour: C.violet.right });
    b.ink();
    for (const u of [30, 86])
      pen.stroke([on(u, 106), on(u, 130)], { w: 7, wander: 0, taper: 0.95 });
  },
  "notice-period": (pen) => {
    block(pen, { x: -36, y: -36, z: -6, w: 72, d: 72, h: 13 }, C.violet).ink();
    const [x, y] = pen.at(0, 0, 10);
    const cup = (far, near) => [
      [x - 33, y - far],
      [x + 33, y - far],
      [x + 31, y - near],
      [x + 6, y - 64],
      [x - 6, y - 64],
      [x - 31, y - near],
    ];
    const [low, high] = [cup(0, 26), cup(128, 102)];
    for (const c of [low, high]) pen.fill(c, "#e4efff", { r: 10 });
    pen.fill(
      [
        [x - 25, y - 94],
        [x + 25, y - 94],
        [x + 4, y - 66],
        [x - 4, y - 66],
      ],
      C.yellow.left,
      { r: 4 },
    );
    pen.fill(
      [
        [x - 31, y - 3],
        [x + 31, y - 3],
        [x + 22, y - 20],
        [x, y - 33],
        [x - 22, y - 20],
      ],
      C.yellow.left,
      { r: 8 },
    );
    pen.stroke(
      [
        [x, y - 66],
        [x, y - 30],
      ],
      { w: 4.4, colour: C.yellow.right, wander: 0 },
    );
    for (const c of [low, high]) pen.outline(c, { r: 10, w: 4.4 });
    block(pen, { x: -36, y: -36, z: 124, w: 72, d: 72, h: 13 }, C.violet).ink();
  },
  // Money a job owes on top of the pay: gratuity in India, the thirteenth salary in Brazil, the aguinaldo in Mexico.
  "bonus-pay": (pen) => {
    const b = block(pen, { x: -50, y: -40, w: 100, d: 80, h: 58 }, C.coral);
    b.ink();
    const lid = block(pen, { x: -56, y: -46, z: 58, w: 112, d: 92, h: 19 }, C.coral);
    for (const [on, wide, tall] of [
      [b.onLeft, 100, 58],
      [b.onRight, 80, 58],
    ])
      pen.shape(
        [
          on(wide / 2 - 10, 0),
          on(wide / 2 + 10, 0),
          on(wide / 2 + 10, tall),
          on(wide / 2 - 10, tall),
        ],
        C.yellow.left,
        { r: 2, w: 3 },
      );
    const top = lid.onTop;
    pen.fill([top(46, 0), top(66, 0), top(66, 92), top(46, 92)], C.yellow.top);
    pen.fill([top(0, 36), top(0, 56), top(112, 56), top(112, 36)], C.yellow.top);
    lid.ink();
    const [x, y] = top(56, 46);
    for (const side of [-1, 1])
      pen.oval(x + side * 19, y - 13, 18, 11, C.yellow.left, { turn: side * 0.5, w: 4 });
    pen.oval(x, y - 6, 8, 8, C.yellow.right, { w: 3.6 });
  },
  "pay-raise": (pen) => {
    for (const [i, c] of [C.sky, C.violet, C.coral].entries())
      block(pen, { x: -70 + i * 48, y: -18, w: 38, d: 38, h: 34 + i * 34 }, c).ink();
    const line = [
      pen.at(-64, 24, 66),
      pen.at(-18, 24, 104),
      pen.at(2, 24, 98),
      pen.at(46, 24, 148),
    ];
    pen.stroke(line, { w: 7, wander: 0, taper: 1, colour: INK });
    const [x, y] = line[3];
    pen.shape(
      [
        [x + 13, y - 14],
        [x + 9, y + 14],
        [x - 15, y - 7],
      ],
      C.yellow.left,
      { r: 3, w: 4 },
    );
  },
  "leave-pay": (pen) => {
    const b = block(pen, { x: -62, y: -8, w: 112, d: 16, h: 112 }, PAPER);
    const on = b.onLeft;
    pen.fill([on(0, 84), on(112, 84), on(112, 112), on(0, 112)], C.violet.left);
    pen.stroke([on(0, 84), on(112, 84)], { w: 3.6 });
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4; i++)
        pen.fill(
          [
            on(12 + i * 24, 60 - j * 23),
            on(27 + i * 24, 60 - j * 23),
            on(27 + i * 24, 74 - j * 23),
            on(12 + i * 24, 74 - j * 23),
          ],
          j === 0 && i > 1 ? C.violet.top : GREY,
          { r: 4 },
        );
    b.ink();
    for (const u of [30, 82])
      pen.stroke([on(u, 101), on(u, 124)], { w: 7, wander: 0, taper: 0.95 });
    const [x, y] = pen.at(44, 16, 22);
    pen.oval(x + 5, y + 4, 29, 30, C.yellow.right, { w: 4.4 });
    pen.oval(x, y, 29, 30, C.yellow.left, { w: 4.4 });
    pen.oval(x, y, 18, 19, null, { w: 3, colour: C.yellow.right });
  },
  "holiday-pay": (pen) => {
    const b = block(pen, { x: -66, y: -20, w: 128, d: 40, h: 84, r: 14 }, C.sky);
    for (const u of [26, 102])
      pen.shape(
        [b.onLeft(u - 7, 0), b.onLeft(u + 7, 0), b.onLeft(u + 7, 84), b.onLeft(u - 7, 84)],
        C.coral.left,
        {
          r: 2,
          w: 3,
        },
      );
    b.ink();
    const [a, z] = [pen.at(-26, 0, 84), pen.at(24, 0, 84)];
    pen.stroke([a, [a[0], a[1] - 22], [z[0], z[1] - 22], z], { w: 8, wander: 0, taper: 1 });
    const [x, y] = b.onLeft(64, 44);
    pen.oval(x, y, 17, 18, C.yellow.left, { w: 4 });
  },
  "overtime-pay": (pen) => {
    const [x, y] = pen.at(0, 0, 62);
    pen.oval(x + 9, y + 6, 62, 64, C.violet.right, { w: 5 });
    pen.oval(x, y, 62, 64, C.violet.left, { w: 5 });
    pen.oval(x, y, 47, 49, "#ffffff", { w: 4 });
    pen.fill(
      [
        [x, y],
        [x, y - 42],
        [x + 24, y - 35],
        [x + 40, y - 12],
        [x + 40, y + 4],
      ],
      C.yellow.left,
      { r: 4 },
    );
    pen.stroke(
      [
        [x, y - 32],
        [x, y],
        [x + 25, y + 8],
      ],
      { w: 6, wander: 0, taper: 1 },
    );
    pen.oval(x, y, 5, 5, INK, { line: false });
  },
  "savings-pay": (pen) => {
    const b = block(pen, { x: -58, y: -34, w: 108, d: 70, h: 104, r: 8 }, C.violet);
    const on = b.onLeft;
    pen.shape([on(12, 12), on(96, 12), on(96, 92), on(12, 92)], C.sky.left, { r: 8, w: 3.6 });
    const [x, y] = on(54, 52);
    pen.oval(x, y, 21, 22, "#ffffff", { w: 4 });
    for (const [u, v] of [
      [0, 1],
      [0.87, -0.5],
      [-0.87, -0.5],
    ])
      pen.stroke(
        [
          [x, y],
          [x + u * 15, y + v * 15],
        ],
        { w: 4.4, wander: 0, taper: 1 },
      );
    b.ink();
    const [cx, cy] = pen.at(56, 30, 6);
    for (const i of [0, 1, 2]) pen.oval(cx, cy - i * 9, 25, 13, C.yellow.left, { w: 3.8 });
  },
};

for (const [name, draw] of Object.entries(ICONS)) {
  if (process.argv[3] && process.argv[3] !== name) continue;
  const pen = new Pen({
    width: 340,
    height: 280,
    origin: [170, 214],
    seed: 5 + name.length * 13,
    line: 5,
  });
  draw(pen);
  await pen.save(`${folder}/${name}.webp`, 320, { on: [200, 230] });
}
