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

// The content type of a build's file, undefined for a kind neither build makes to be served.
export const contentType = (name: string): string | undefined =>
  TYPES[path.extname(name).slice(1).toLowerCase()];
