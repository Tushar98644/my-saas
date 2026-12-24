import { brotliCompressSync, brotliDecompressSync, constants } from "node:zlib";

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

// The app writes `post` empty, so text there comes from an older app and is the newer of the two.
export function unpackPost(bytes: Uint8Array | null | undefined, text: string): string {
  if (text || !bytes || bytes.length === 0) return text;
  return brotliDecompressSync(bytes).toString("utf8");
}
