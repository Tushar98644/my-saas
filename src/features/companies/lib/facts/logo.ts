import { createHash } from "node:crypto";
import sharp from "sharp";
import type { Fetcher } from "./refresh";
import { attr, parseHtml } from "./html";
import { mentions, sameName } from "./names";

// A company's logo: the icon its own home page gives for a phone's home screen or a browser tab, read by the company
// refresh under the same rules as its pages, or the one it put on its hiring page (hiring-page.ts), else the logo its
// own job page names for it (schema.org JobPosting), kept as one small square picture. None of them, no logo.

export const LOGO_SIZE = 112;
const MIN_SIDE = 32;
// Smaller than this, a picture is drawn with room around it instead of stretched over the whole tile.
const FULL_SIDE = 48;
const SMALL_BOX = 72;
// Pictures are trimmed at this size, the same for a drawing (svg) as for a photo.
const TRIM_SIDE = 512;
// Longer than this even with its margin: never a logo.
const MAX_WHOLE_RATIO = 12;
export const ICON_RATIO = 1.6;
// A job page's logo is often the company's written name.
export const BOARD_RATIO = 4;
// The last resort, a long name drawn small, when there is no other picture.
export const WORD_RATIO = 6;
const MAX_TRIES = 4;
const MAX_PIXELS = 4096 * 4096;

// The icons a home page names, the likeliest to be large and square first, then where phones look without being told.
export function iconUrls(html: string, home: URL): URL[] {
  const found: { href: string; rank: number; side: number }[] = [];
  for (const [, attrs] of html.matchAll(/<link\b([^<>]*)>/gi)) {
    const rel = attr(attrs!, "rel").toLowerCase().split(/\s+/);
    const href = attr(attrs!, "href");
    if (!href || href.startsWith("data:")) continue;
    const side = Number(/^(\d+)x/i.exec(attr(attrs!, "sizes"))?.[1] ?? 0);
    const svg = /\.svg(?:\?|$)/i.test(href) || attr(attrs!, "type") === "image/svg+xml";
    if (rel.some((word) => word.startsWith("apple-touch-icon")))
      found.push({ href, rank: 0, side });
    else if (rel.includes("icon")) found.push({ href, rank: svg || side >= 96 ? 1 : 3, side });
  }
  found.push(
    { href: "/apple-touch-icon.png", rank: 2, side: 0 },
    { href: "/favicon.ico", rank: 4, side: 0 },
  );
  found.sort((a, b) => a.rank - b.rank || b.side - a.side);
  const urls = new Map<string, URL>();
  for (const { href } of found)
    try {
      const url = new URL(href, home);
      if (/^https?:$/.test(url.protocol)) urls.set(url.href, url);
    } catch {
      // Not an address.
    }
  return [...urls.values()].slice(0, MAX_TRIES);
}

// One old bitmap of an .ico file as a PNG: 32, 24 or 8 bits a pixel, rows bottom up, then a mask of see-through pixels.
async function pngOfBitmap(part: Buffer): Promise<Buffer | null> {
  if (part.length < 40 || part.readUInt32LE(0) !== 40 || part.readUInt32LE(16) !== 0) return null;
  const [side, bits] = [part.readInt32LE(4), part.readUInt16LE(14)];
  if (side < MIN_SIDE || side > 256 || part.readInt32LE(8) !== side * 2) return null;
  if (![8, 24, 32].includes(bits)) return null;
  const colours = bits === 8 ? part.readUInt32LE(32) || 256 : 0;
  const start = 40 + colours * 4;
  const row = Math.ceil((side * bits) / 32) * 4;
  const maskRow = Math.ceil(side / 32) * 4;
  const mask = start + row * side;
  if (colours > 256 || part.length < mask + (bits === 32 ? 0 : maskRow * side)) return null;
  const out = Buffer.alloc(side * side * 4);
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      const line = side - 1 - y;
      const from = start + line * row + (x * bits) / 8;
      const at = bits === 8 ? 40 + part[from]! * 4 : from;
      const to = (y * side + x) * 4;
      [out[to], out[to + 1], out[to + 2]] = [part[at + 2]!, part[at + 1]!, part[at]!];
      const hidden = bits !== 32 && (part[mask + line * maskRow + (x >> 3)]! >> (7 - (x & 7))) & 1;
      out[to + 3] = bits === 32 ? part[from + 3]! : hidden ? 0 : 255;
    }
  return sharp(out, { raw: { width: side, height: side, channels: 4 } })
    .png()
    .toBuffer();
}

// The largest PNG inside an .ico file, else its largest old bitmap.
async function pngOfIco(bytes: Buffer): Promise<Buffer | null> {
  if (bytes.length < 22 || bytes.readUInt32LE(0) !== 0x00010000) return null;
  let best: Buffer | null = null;
  let bitmap: Buffer | null = null;
  for (let i = 0; i < Math.min(bytes.readUInt16LE(4), 20) && 22 + i * 16 <= bytes.length; i++) {
    const size = bytes.readUInt32LE(6 + i * 16 + 8);
    const at = bytes.readUInt32LE(6 + i * 16 + 12);
    const part = bytes.subarray(at, at + size);
    if (
      part.length > 8 &&
      part.readUInt32BE(0) === 0x89504e47 &&
      (!best || part.length > best.length)
    )
      best = part;
    else if (
      part.length > 40 &&
      part.readUInt32LE(0) === 40 &&
      (!bitmap || part.length > bitmap.length)
    )
      bitmap = part;
  }
  return best ?? (bitmap && pngOfBitmap(bitmap));
}

// The picture without an empty margin, clear or white, so a name drawn small in a big white square fills its box. A
// coloured square (an app icon) keeps its colour to the edge.
async function trimmed(input: Buffer, density?: number) {
  const { data, info } = await sharp(input, {
    limitInputPixels: MAX_PIXELS,
    ...(density ? { density } : {}),
  })
    .ensureAlpha()
    .resize(TRIM_SIDE, TRIM_SIDE, { fit: "inside", withoutEnlargement: true })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const clear = data[3]! < 12;
  // On a clear ground white is part of the mark, so only clear is margin there.
  const empty = (x: number, y: number) => {
    const at = (y * width + x) * 4;
    return clear
      ? data[at + 3]! < 12
      : data[at + 3]! > 243 && Math.min(data[at]!, data[at + 1]!, data[at + 2]!) > 247;
  };
  const row = (y: number) => Array.from({ length: width }, (_, x) => x).every((x) => empty(x, y));
  const column = (x: number) =>
    Array.from({ length: height }, (_, y) => y).every((y) => empty(x, y));
  let [top, bottom, left, right] = [0, height - 1, 0, width - 1];
  while (top < bottom && row(top)) top++;
  while (bottom > top && row(bottom)) bottom--;
  while (left < right && column(left)) left++;
  while (right > left && column(right)) right--;
  const [w, h] = [right - left + 1, bottom - top + 1];
  if (w < 8 || h < 2 || (w === width && h === height)) return null;
  const png = await sharp(data, { raw: { width, height, channels: 4 } })
    .extract({ left, top, width: w, height: h })
    .png()
    .toBuffer();
  return { png, width: w, height: h };
}

// The icon as a square webp, or null when it is too small, too long or empty. A white mark with no background gets a
// dark one, so it can be seen on a white page. Too long is measured without the empty margin, but a square picture with
// a long name in it is still taken when ratio allows long ones.
export async function logoPicture(bytes: Buffer, ratio = ICON_RATIO): Promise<Buffer | null> {
  try {
    const input =
      bytes.length > 4 && bytes.readUInt32LE(0) === 0x00010000 ? await pngOfIco(bytes) : bytes;
    if (!input) return null;
    const meta = await sharp(input, { limitInputPixels: MAX_PIXELS }).metadata();
    const svg = meta.format === "svg";
    const long = (w: number, h: number) => Math.max(w, h) / Math.min(w, h);
    if (!meta.width || !meta.height) return null;
    if (!svg && Math.max(meta.width, meta.height) < MIN_SIDE) return null;
    const density = svg
      ? Math.min(2_400, Math.max(72, (72 * LOGO_SIZE * 2) / Math.min(meta.width, meta.height)))
      : undefined;
    const whole = long(meta.width, meta.height);
    const cut = whole > MAX_WHOLE_RATIO ? null : await trimmed(input, density);
    const [width, height] = cut ? [cut.width, cut.height] : [meta.width, meta.height];
    const shape = long(width, height);
    if (shape > ratio && !(ratio > ICON_RATIO && whole <= ICON_RATIO)) return null;
    const wide = shape > ICON_RATIO;
    const most = wide ? LOGO_SIZE - 4 : cut ? LOGO_SIZE - 10 : LOGO_SIZE;
    // A small picture is not blown up into a blur.
    const box =
      svg || Math.min(width, height) >= FULL_SIDE || (wide && Math.max(width, height) >= most / 1.5)
        ? most
        : SMALL_BOX;
    const room = (LOGO_SIZE - box) / 2;
    const clear = { r: 0, g: 0, b: 0, alpha: 0 };
    const square = await sharp(cut?.png ?? input, {
      limitInputPixels: MAX_PIXELS,
      ...(density && !cut ? { density } : {}),
    })
      .ensureAlpha()
      .resize(box, box, { fit: "contain", background: clear })
      .extend({ top: room, bottom: room, left: room, right: room, background: clear })
      .raw()
      .toBuffer();
    let [seen, light, low, high] = [0, 0, 255, 0];
    for (let i = 0; i < square.length; i += 4) {
      if (square[i + 3]! < 128) continue;
      const tone = 0.3 * square[i]! + 0.59 * square[i + 1]! + 0.11 * square[i + 2]!;
      seen++;
      if (tone > 225) light++;
      low = Math.min(low, tone);
      high = Math.max(high, tone);
    }
    const all = square.length / 4;
    // Nothing drawn, or one flat square.
    if (seen < all * (wide ? 0.008 : 0.02) || (seen > all * 0.97 && high - low < 12)) return null;
    const picture = sharp(square, { raw: { width: LOGO_SIZE, height: LOGO_SIZE, channels: 4 } });
    const white = seen < all * 0.9 && light > seen * 0.9;
    return await picture
      .flatten({ background: white ? "#1c1c1c" : "#ffffff" })
      .webp({ quality: 86 })
      .toBuffer();
  } catch {
    // Not a picture this can read.
    return null;
  }
}

export const logoVersion = (picture: Buffer) =>
  createHash("sha1").update(picture).digest("hex").slice(0, 8);

export async function readLogo(html: string, home: URL, fetcher: Fetcher): Promise<Buffer | null> {
  let wide: Buffer | null = null;
  for (const url of iconUrls(html, home))
    try {
      const { bytes } = await fetcher.page(url, { accept: "image/*" });
      const picture = bytes ? await logoPicture(bytes) : null;
      if (picture) return picture;
      if (bytes) wide ??= await logoPicture(bytes, BOARD_RATIO);
    } catch {
      // Missing or not allowed: the next one.
    }
  return wide;
}

// The icon of a company's website as DuckDuckGo keeps it, for a site that refuses bots or whose icon can't be read.
// Google's icon service closes its robots.txt to us; this one is open.
export async function readKnownIcon(domain: string, fetcher: Fetcher): Promise<Buffer | null> {
  try {
    const url = `https://icons.duckduckgo.com/ip3/${domain}.ico`;
    const { bytes } = await fetcher.page(url, { accept: "image/*" });
    return bytes ? await logoPicture(bytes) : null;
  } catch {
    // None kept for this website.
    return null;
  }
}

// The logo a job page gives for its hiring organization, when that is this company.
export function jobPageLogo(html: string, page: URL, company: string): URL | null {
  const nodes: unknown[] = [...parseHtml(html).jsonLd];
  for (let node = nodes.shift(); node; node = nodes.shift()) {
    if (Array.isArray(node)) nodes.push(...node);
    if (typeof node !== "object") continue;
    const { hiringOrganization: org, "@graph": graph } = node as Record<string, unknown>;
    if (graph) nodes.push(graph);
    if (typeof org !== "object" || org === null) continue;
    const { name, logo } = org as Record<string, unknown>;
    const href =
      typeof logo === "object" && logo !== null ? (logo as Record<string, unknown>).url : logo;
    if (typeof name !== "string" || typeof href !== "string" || !href) continue;
    if (!sameName(name, company) && !mentions(name, company) && !mentions(company, name)) continue;
    try {
      const url = new URL(href, page);
      if (/^https?:$/.test(url.protocol)) return url;
    } catch {
      // Not an address.
    }
  }
  return null;
}

export async function readJobPageLogo(
  html: string,
  page: URL,
  company: string,
  fetcher: Fetcher,
): Promise<Buffer | null> {
  const url = jobPageLogo(html, page, company);
  if (!url) return null;
  try {
    const { bytes } = await fetcher.page(url, { accept: "image/*" });
    return bytes ? await logoPicture(bytes, BOARD_RATIO) : null;
  } catch {
    // Missing or not allowed.
    return null;
  }
}
