import path from "node:path";

const TYPES: Record<string, string> = {
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  json: "application/json",
  svg: "image/svg+xml",
  woff2: "font/woff2",
  avif: "image/avif",
  webp: "image/webp",
  png: "image/png",
  ico: "image/x-icon",
};

export const contentType = (name: string): string | undefined =>
  TYPES[path.extname(name).slice(1).toLowerCase()];
