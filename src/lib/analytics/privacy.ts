type Props = Record<string, unknown>;

const EMAIL = /[\p{L}\p{N}._%+*-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/u;
// Share links are the key to someone's resume.
const SHARE_PATH = /(\/s\/)[^/?#\s]+/g;
const MAX_STRING = 120;

function isUrlKey(key: string): boolean {
  const name = key.toLowerCase();
  return (
    name.includes("url") ||
    name.includes("referrer") ||
    name.includes("pathname") ||
    name === "$host"
  );
}

export function cleanUrl(value: string): string {
  const cut = value.search(/[?#]/);
  const path = cut === -1 ? value : value.slice(0, cut);
  return path.replace(SHARE_PATH, "$1:token");
}

function cleanValue(key: string, value: unknown): unknown {
  if (typeof value !== "string") return value;
  if (isUrlKey(key)) {
    const url = cleanUrl(value);
    return EMAIL.test(url) ? undefined : url;
  }
  if (EMAIL.test(value)) return undefined;
  if (value.length > MAX_STRING && !key.startsWith("$")) return undefined;
  return value;
}

export function cleanProps(props: Props | undefined): Props {
  const clean: Props = {};
  if (!props) return clean;
  for (const [key, value] of Object.entries(props)) {
    if (value !== null && typeof value === "object") continue;
    const kept = cleanValue(key, value);
    if (kept !== undefined) clean[key] = kept;
  }
  return clean;
}

export function trackingRefused(nav: Navigator | undefined, legacyDnt?: string | null): boolean {
  if (!nav) return true;
  const signals = nav as Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string };
  const dnt = nav.doNotTrack ?? signals.msDoNotTrack ?? legacyDnt;
  return dnt === "1" || dnt === "yes" || signals.globalPrivacyControl === true;
}

export function trackingRefusedByHeaders(headers: { get(name: string): string | null }): boolean {
  return headers.get("dnt") === "1" || headers.get("sec-gpc") === "1";
}
