// next.config.ts reads this too, so its one import is by path.
import { staticFilesUrl } from "../../lib/assets/static-files-url";

// Only with files on the CDN: the site's own are gone with the next deploy, but not older pages.
const KEPT = "public, max-age=21600, stale-while-revalidate=21600";
const PRIVATE = /\b(login|account)\b/;
export const keptHeaders = (
  name: string,
  env: Readonly<Record<string, string | undefined>>,
): Record<string, string> =>
  staticFilesUrl(env) && !PRIVATE.test(name) ? { "Cache-Control": KEPT } : {};

export const PRINTED_LIST = "generated/light/files.json";
export type PrintedPage = { address: string; file: string };
