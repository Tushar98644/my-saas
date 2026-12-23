import { staticFilesUrl } from "@/lib/assets/static-files-url";
import { LEAN_ASSET_DIR, LEAN_ASSET_PREFIX } from "./paths";

// A finished company or job list page, printed on GitHub: its fonts, drawings and script at the CDN's address, the ones the
// site's own pages use, so a visitor who goes on has them already. The run puts the fonts there (cdnKeyOf); the script is
// the live deployment's (scripts/site-build/static-files.ts). Off without STATIC_FILES_URL, as on the site.
export function filesOnCdn(html: string): string {
  const cdn = process.env.STATIC_FILES_URL?.trim().replace(/\/+$/, "");
  return cdn ? html.replaceAll(`/${LEAN_ASSET_DIR}/`, `${cdn}/${LEAN_ASSET_PREFIX}`) : html;
}
export const cdnKeyOf = (file: string) => `${LEAN_ASSET_PREFIX}${file}`;

// The address a page gives a built asset: the CDN's in a production build (docs/static-files.md), the site's own
// everywhere else, as on GitHub, where the company and job list pages are printed.
export function servedAsset(file: string): string {
  const cdn = staticFilesUrl(process.env);
  return cdn ? `${cdn}/${LEAN_ASSET_PREFIX}${file}` : `/${LEAN_ASSET_DIR}/${file}`;
}

// Cloudflare swaps an email link in any page it serves for one of its own (/cdn-cgi/…), which is a dead link once the
// page is shown at the site's address. Its own marks tell it to leave the link alone.
export const keepEmails = (html: string) =>
  html.replace(/<a [^>]*href="?mailto:[\s\S]*?<\/a>/g, "<!--email_off-->$&<!--/email_off-->");
