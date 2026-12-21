import { staticFilesUrl } from "@/lib/assets/static-files-url";
import { LEAN_ASSET_DIR, LEAN_ASSET_PREFIX } from "./paths";

// The address a page gives a built asset: the CDN's in a production build (docs/static-files.md), the site's own
// everywhere else, as on GitHub, where the company and job list pages are printed.
export function servedAsset(file: string): string {
  const cdn = staticFilesUrl(process.env);
  return cdn ? `${cdn}/${LEAN_ASSET_PREFIX}${file}` : `/${LEAN_ASSET_DIR}/${file}`;
}
