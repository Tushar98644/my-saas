import { brotliCompressSync, brotliDecompressSync, constants } from "node:zlib";

// A feed's post as listings.post_br keeps it: Brotli at its best for text, under half of what Postgres' own
// compression (pglz) kept of the same post in `post` (docs/database.md, listings). No bytes for no post.
export function packPost(text: string): Buffer {
  if (!text) return Buffer.alloc(0);
  return brotliCompressSync(text, {
    params: {
      [constants.BROTLI_PARAM_QUALITY]: constants.BROTLI_MAX_QUALITY,
      [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_TEXT,
      [constants.BROTLI_PARAM_SIZE_HINT]: Buffer.byteLength(text),
    },
  });
}

// The stored post. The app writes `post` empty, so text there was written by an app from before post_br (a row
// stored before 2026-12-16, or rewritten by the old app during that deploy) and is the newer of the two.
export function unpackPost(bytes: Uint8Array | null | undefined, text: string): string {
  if (text || !bytes || bytes.length === 0) return text;
  return brotliDecompressSync(bytes).toString("utf8");
}
