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
  for (const [, attrs] of html.matchAll(/<link\b([^>]*)>/gi)) {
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

// The icon as a square webp, or null when it is too small, too long or empty. A white mark with no background gets a
// dark one, so it can be seen on a white page.
export async function logoPicture(bytes: Buffer, ratio = ICON_RATIO): Promise<Buffer | null> {
  try {
    const input =
      bytes.length > 4 && bytes.readUInt32LE(0) === 0x00010000 ? await pngOfIco(bytes) : bytes;
    if (!input) return null;
    const meta = await sharp(input, { limitInputPixels: MAX_PIXELS }).metadata();
    const [width, height] = [meta.width ?? 0, meta.height ?? 0];
    const svg = meta.format === "svg";
    if (!width || !height || Math.max(width, height) / Math.min(width, height) > ratio) return null;
    if (!svg && Math.max(width, height) < MIN_SIDE) return null;
    const wide = Math.max(width, height) / Math.min(width, height) > ICON_RATIO;
    const box = wide
      ? LOGO_SIZE - 16
      : !svg && Math.min(width, height) < FULL_SIDE
        ? SMALL_BOX
        : LOGO_SIZE;
    const room = (LOGO_SIZE - box) / 2;
    const clear = { r: 0, g: 0, b: 0, alpha: 0 };
    const square = await sharp(input, {
      limitInputPixels: MAX_PIXELS,
      ...(svg
        ? { density: Math.min(2_400, Math.max(72, (72 * LOGO_SIZE * 2) / Math.min(width, height))) }
        : {}),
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
  for (const url of iconUrls(html, home))
    try {
      const { bytes } = await fetcher.page(url, { accept: "image/*" });
      const picture = bytes ? await logoPicture(bytes) : null;
      if (picture) return picture;
    } catch {
      // Missing or not allowed: the next one.
    }
  return null;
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
