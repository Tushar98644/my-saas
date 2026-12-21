// The lean pages' title face (src/lean/fonts/newsreader-title-latin.woff2): Newsreader's own latin file cut down to
// the one weight and size the titles use, about a tenth of it. Kerning is kept, as a kern table.
// node scripts/assets/title-font.mjs <newsreader latin .woff2, as next/font downloads it> [out.woff2]
import { readFileSync, writeFileSync } from "node:fs";
import { brotliCompressSync, constants } from "node:zlib";
import * as fontkit from "fontkit";

const [source, out = "src/lean/fonts/newsreader-title-latin.woff2"] = process.argv.slice(2);
// What getVariation() does, which can't open a woff2 file a second time: unpack the drawings first, then lay the axes
// over the same font. fontkit works out _variationProcessor once, so the copy needs its own.
const whole = fontkit.create(readFileSync(source));
whole.getGlyph(0);
const AXES = { wght: 400, opsz: 36 };
const font = Object.create(whole);
font._glyphs = {};
font.variationCoords = whole.fvar.axis.map(
  (axis) => AXES[axis.axisTag.trim()] ?? axis.defaultValue,
);
let own = Object.getPrototypeOf(whole);
while (!Object.hasOwn(own, "_variationProcessor")) own = Object.getPrototypeOf(own);
Object.getOwnPropertyDescriptor(own, "_variationProcessor").get.call(font);

const u8 = (n) => Buffer.from([n & 255]);
const u16 = (n) => Buffer.from([(n >> 8) & 255, n & 255]);
const u32 = (n) => Buffer.from([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);

// Glyph 0 (missing glyph), then one for each letter; letters that share a drawing share a glyph.
const ids = new Map([[0, 0]]);
const glyphs = [font.getGlyph(0)];
const letters = [];
for (const code of [...font.characterSet].sort((a, b) => a - b)) {
  if (code > 0xffff) continue;
  const glyph = font.glyphForCodePoint(code);
  if (!ids.has(glyph.id)) {
    ids.set(glyph.id, glyphs.length);
    glyphs.push(glyph);
  }
  letters.push([code, ids.get(glyph.id)]);
}

// One glyph's outline from its varied path: quadratic curves, whole units.
function outline(glyph) {
  const contours = [];
  let points = [];
  for (const { command, args } of glyph.path.commands) {
    const at = args.map(Math.round);
    if (command === "moveTo") contours.push((points = [[at[0], at[1], 1]]));
    else if (command === "lineTo") points.push([at[0], at[1], 1]);
    else if (command === "quadraticCurveTo") points.push([at[0], at[1], 0], [at[2], at[3], 1]);
    else if (command !== "closePath") throw new Error(`${glyph.name}: ${command}`);
  }
  for (const contour of contours) {
    const [first, last] = [contour[0], contour.at(-1)];
    if (contour.length > 1 && last[2] && first[0] === last[0] && first[1] === last[1])
      contour.pop();
  }
  const all = contours.flat();
  if (!all.length) return { data: Buffer.alloc(0), box: null, points: 0, contours: 0 };
  const [xs, ys] = [all.map((p) => p[0]), all.map((p) => p[1])];
  const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const [flags, dx, dy] = [[], [], []];
  let [x, y] = [0, 0];
  for (const [px, py, on] of all) {
    let flag = on;
    for (const [delta, list, short, same] of [
      [px - x, dx, 2, 16],
      [py - y, dy, 4, 32],
    ]) {
      if (delta === 0) flag |= same;
      else if (Math.abs(delta) < 256) {
        flag |= short | (delta > 0 ? same : 0);
        list.push(u8(Math.abs(delta)));
      } else list.push(u16(delta));
    }
    flags.push(u8(flag));
    [x, y] = [px, py];
  }
  let end = -1;
  const ends = contours.map((contour) => u16((end += contour.length)));
  const data = Buffer.concat([
    u16(contours.length),
    ...box.map(u16),
    ...ends,
    u16(0),
    ...flags,
    ...dx,
    ...dy,
  ]);
  return {
    data: Buffer.concat([data, Buffer.alloc((4 - (data.length % 4)) % 4)]),
    box,
    points: all.length,
    contours: contours.length,
  };
}

const drawn = glyphs.map(outline);
const offsets = [0];
for (const { data } of drawn) offsets.push(offsets.at(-1) + data.length);
const widths = glyphs.map((glyph) => Math.round(glyph.advanceWidth));
const boxes = drawn.map(({ box }) => box).filter(Boolean);
const box = [0, 1, 2, 3].map((i) => Math[i < 2 ? "min" : "max"](...boxes.map((b) => b[i])));

// cmap format 4: runs of letters whose glyphs follow one another.
const runs = [];
for (const [code, id] of letters) {
  const run = runs.at(-1);
  if (run && code === run.to + 1 && id - code === run.delta) run.to = code;
  else runs.push({ from: code, to: code, delta: id - code });
}
runs.push({ from: 0xffff, to: 0xffff, delta: 1 });
const search = (n, size) => {
  const log = Math.floor(Math.log2(n));
  return [2 ** log * size, log, (n - 2 ** log) * size].map(u16);
};
const part4 = Buffer.concat([
  u16(runs.length * 2),
  ...search(runs.length, 2),
  ...runs.map((run) => u16(run.to)),
  u16(0),
  ...runs.map((run) => u16(run.from)),
  ...runs.map((run) => u16(run.delta)),
  ...runs.map(() => u16(0)),
]);
const cmap = Buffer.concat([
  u16(0),
  u16(1),
  u16(3),
  u16(1),
  u32(12),
  u16(4),
  u16(part4.length + 6),
  u16(0),
  part4,
]);

// Kerning between the letters titles are made of.
const PAIRED = [
  ..."ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzäöüßáéíóúñãçêôà0123456789.,:;?!'’“”-$ ",
];
const pairs = [];
for (const a of PAIRED)
  for (const b of PAIRED) {
    const run = font.layout(a + b, { liga: false });
    if (run.glyphs.length !== 2) continue;
    const kern = Math.round(run.positions[0].xAdvance - run.glyphs[0].advanceWidth);
    const [left, right] = run.glyphs.map((glyph) => ids.get(glyph.id));
    if (kern && left !== undefined && right !== undefined) pairs.push([left, right, kern]);
  }
pairs.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const unique = pairs.filter(([a, b], i) => !i || pairs[i - 1][0] !== a || pairs[i - 1][1] !== b);
const kern = Buffer.concat([
  u16(0),
  u16(1),
  u16(0),
  u16(14 + unique.length * 6),
  u16(1),
  u16(unique.length),
  ...search(unique.length, 6),
  ...unique.flat().map(u16),
]);

// A table as it stands in the file, unpacked.
const raw = (tag) => {
  const { pos, buffer } = font._getTableStream(tag);
  return Buffer.from(buffer.subarray(pos, pos + font.directory.tables[tag].length));
};
const head = raw("head");
box.forEach((n, i) => head.writeInt16BE(n, 36 + i * 2));
head.writeInt16BE(1, 50); // long loca offsets
const hhea = raw("hhea");
hhea.writeUInt16BE(Math.max(...widths), 10);
hhea.writeUInt16BE(glyphs.length, 34);
const maxp = raw("maxp");
maxp.writeUInt16BE(glyphs.length, 4);
maxp.writeUInt16BE(Math.max(...drawn.map((d) => d.points)), 6);
maxp.writeUInt16BE(Math.max(...drawn.map((d) => d.contours)), 8);
for (let at = 10; at < 32; at += 2) maxp.writeUInt16BE(at === 14 ? 1 : 0, at);
const post = Buffer.concat([raw("post").subarray(0, 32)]);
post.writeUInt32BE(0x00030000, 0);

// Tables by tag; woff2 numbers the common ones.
const KNOWN = [
  "cmap",
  "head",
  "hhea",
  "hmtx",
  "maxp",
  "name",
  "OS/2",
  "post",
  "cvt ",
  "fpgm",
  "glyf",
  "loca",
  "prep",
  "CFF ",
  "VORG",
  "EBDT",
  "EBLC",
  "gasp",
  "hdmx",
  "kern",
];
const tables = {
  cmap,
  head,
  hhea,
  hmtx: Buffer.concat(glyphs.flatMap((_, i) => [u16(widths[i]), u16(drawn[i].box?.[0] ?? 0)])),
  maxp,
  name: raw("name"),
  "OS/2": raw("OS/2"),
  post,
  glyf: Buffer.concat(drawn.map(({ data }) => data)),
  loca: Buffer.concat(offsets.map(u32)),
  kern,
};
const base128 = (n) => {
  const bytes = [n & 127];
  for (let rest = n >>> 7; rest; rest >>>= 7) bytes.unshift((rest & 127) | 128);
  return Buffer.from(bytes);
};
const directory = Buffer.concat(
  Object.entries(tables).flatMap(([tag, data]) => {
    // Version 3 says glyf and loca are stored as they are.
    const plain = tag === "glyf" || tag === "loca" ? 3 << 6 : 0;
    return [u8(KNOWN.indexOf(tag) | plain), base128(data.length)];
  }),
);
const packed = brotliCompressSync(Buffer.concat(Object.values(tables)), {
  params: {
    [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_FONT,
    [constants.BROTLI_PARAM_QUALITY]: 11,
  },
});
const count = Object.keys(tables).length;
const sfnt =
  12 + count * 16 + Object.values(tables).reduce((sum, t) => sum + Math.ceil(t.length / 4) * 4, 0);
const body = Buffer.concat([directory, packed]);
const pad = Buffer.alloc((4 - (body.length % 4)) % 4);
const header = Buffer.concat([
  Buffer.from("wOF2"),
  u32(0x00010000),
  u32(48 + body.length + pad.length),
  u16(count),
  u16(0),
  u32(sfnt),
  u32(packed.length),
  u16(1),
  u16(0),
  Buffer.alloc(20),
]);
writeFileSync(out, Buffer.concat([header, body, pad]));
console.log(
  out,
  48 + body.length + pad.length,
  "bytes,",
  glyphs.length,
  "glyphs,",
  unique.length,
  "pairs",
);
