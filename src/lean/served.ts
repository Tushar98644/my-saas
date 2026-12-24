import { staticFilesUrl } from "@/lib/assets/static-files-url";
import { LEAN_ASSET_DIR, LEAN_ASSET_PREFIX } from "./paths";

export function filesOnCdn(html: string): string {
  const cdn = process.env.STATIC_FILES_URL?.trim().replace(/\/+$/, "");
  return cdn ? html.replaceAll(`/${LEAN_ASSET_DIR}/`, `${cdn}/${LEAN_ASSET_PREFIX}`) : html;
}
export const cdnKeyOf = (file: string) => `${LEAN_ASSET_PREFIX}${file}`;

export function servedAsset(file: string): string {
  const cdn = staticFilesUrl(process.env);
  return cdn ? `${cdn}/${LEAN_ASSET_PREFIX}${file}` : `/${LEAN_ASSET_DIR}/${file}`;
}

// Cloudflare swaps email links for /cdn-cgi/… ones, dead at the site's address; its marks stop it.
export const keepEmails = (html: string) =>
  html.replace(/<a [^>]*href="?mailto:[\s\S]*?<\/a>/g, "<!--email_off-->$&<!--/email_off-->");
