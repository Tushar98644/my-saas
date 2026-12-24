import { JOB_MATCHES, OPTIONAL_HOSTS } from "../manifest";
import type { ChromeApi, RegisteredScript } from "./chrome";

export const ALL_SITES = OPTIONAL_HOSTS;
export const SCOUT_ID = "otto-scout";

export function scoutScript(ottoOrigin: string): RegisteredScript {
  return {
    id: SCOUT_ID,
    matches: ALL_SITES,
    excludeMatches: [`${ottoOrigin}/*`],
    js: ["scout.js"],
    runAt: "document_idle",
    allFrames: true,
    persistAcrossSessions: true,
  };
}

const sameScript = (a: RegisteredScript, b: RegisteredScript) =>
  JSON.stringify([a.matches, a.excludeMatches, a.js, a.allFrames]) ===
  JSON.stringify([b.matches, b.excludeMatches, b.js, b.allFrames]);

export async function syncScout(
  api: Pick<ChromeApi, "permissions" | "scripting">,
  ottoOrigin: string,
): Promise<boolean> {
  const granted = await api.permissions.contains({ origins: ALL_SITES });
  const wanted = scoutScript(ottoOrigin);
  const [registered] = await api.scripting.getRegisteredContentScripts({ ids: [SCOUT_ID] });
  if (registered && (!granted || !sameScript(registered, wanted))) {
    await api.scripting.unregisterContentScripts({ ids: [SCOUT_ID] });
  }
  if (granted && (!registered || !sameScript(registered, wanted))) {
    await api.scripting.registerContentScripts([wanted]);
  }
  return granted;
}

function matches(pattern: string, url: URL): boolean {
  const parts = /^(https?):\/\/([^/]+)(\/.*)$/.exec(pattern);
  if (!parts || url.protocol !== `${parts[1]}:`) return false;
  const [, , host, path] = parts as unknown as [string, string, string, string];
  const name = url.hostname.toLowerCase();
  const hostOk = host.startsWith("*.")
    ? name === host.slice(2) || name.endsWith(host.slice(1))
    : name === host;
  const glob = new RegExp(`^${path.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`);
  return hostOk && glob.test(url.pathname + url.search);
}

export function manifestCovers(href: string, framed: boolean): boolean {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return false;
  }
  return JOB_MATCHES.some(
    (pattern) => (!framed || pattern.includes("greenhouse")) && matches(pattern, url),
  );
}
