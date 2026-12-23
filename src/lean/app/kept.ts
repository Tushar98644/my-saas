// next.config.ts reads this too, so its one import is by path.
import { staticFilesUrl } from "../../lib/assets/static-files-url";

// The same page for everyone, so a browser may show it again for six hours without asking, and for the rest of twelve
// hours while it asks for the new one behind it. Only with the static files on the CDN, which keeps the files an older
// page names (docs/static-files.md): from the site itself they are gone with the next deploy. Signing in is never kept.
const KEPT = "public, max-age=21600, stale-while-revalidate=21600";
const PRIVATE = /\b(login|account)\b/;
export const keptHeaders = (
  name: string,
  env: Readonly<Record<string, string | undefined>>,
): Record<string, string> =>
  staticFilesUrl(env) && !PRIVATE.test(name) ? { "Cache-Control": KEPT } : {};

// The light pages printed as files by ./build.ts: next.config.ts reads this list and points their addresses at them.
export const PRINTED_LIST = "generated/light/files.json";
export type PrintedPage = { address: string; file: string };
