// The corner every scene stands on: two avenues that meet in front, with a crossing on each.
export function street(pen, { from = 300, wide = 64, long = 286, road = "#e3e7f2" } = {}) {
  const to = from + wide;
  const quad = (x0, y0, x1, y1) => [pen.at(x0, y0), pen.at(x1, y0), pen.at(x1, y1), pen.at(x0, y1)];
  pen.fill(quad(from, -long, to, to), road, { r: 16 });
  pen.fill(quad(-long, from, to, to), road, { r: 16 });
  const mid = from + wide / 2;
  for (let i = -long + 16; i < from - 70; i += 48) {
    pen.stroke([pen.at(mid, i), pen.at(mid, i + 25)], { w: 4.4, colour: "#ffffff", wander: 0.3 });
    pen.stroke([pen.at(i, mid), pen.at(i + 25, mid)], { w: 4.4, colour: "#ffffff", wander: 0.3 });
  }
  for (let i = 0; i < 4; i++) {
    const a = from + 5 + i * 15;
    pen.fill(quad(a, from - 40, a + 8, from - 10), "#ffffff");
    pen.fill(quad(from - 40, a, from - 10, a + 8), "#ffffff");
  }
  // Curbs: the near corner is round, the far side runs on past the drawing.
  const bend = Array.from({ length: 9 }, (_, i) => {
    const a = (Math.PI / 2) * (i / 8);
    return pen.at(from - 26 + 26 * Math.cos(a), from - 26 + 26 * Math.sin(a));
  });
  pen.stroke([pen.at(from, -long), ...bend, pen.at(-long, from)], { w: 3.2 });
  const far = Array.from({ length: 9 }, (_, i) => {
    const a = (Math.PI / 2) * (i / 8);
    return pen.at(to - 34 + 34 * Math.cos(a), to - 34 + 34 * Math.sin(a));
  });
  pen.stroke([pen.at(to, -long + 20), ...far, pen.at(-long + 20, to)], { w: 3.2 });
}
