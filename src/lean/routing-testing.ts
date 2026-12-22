// next.config.ts's rules and the proxy's matcher, followed the way Next and Vercel follow them (tests only).
import type { RouteHas } from "next/dist/lib/load-custom-routes";
import { getPathMatch } from "next/dist/shared/lib/router/utils/path-match";
import {
  matchHas,
  prepareDestination,
} from "next/dist/shared/lib/router/utils/prepare-destination";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import nextConfig from "../../next.config";
import { config } from "../proxy";

type Rule = { source: string; destination: string; has?: RouteHas[]; missing?: RouteHas[] };
type VercelRoute = { src: string; dest?: string; headers?: { Location?: string } };

export const ORIGIN = "https://otto.test";
export const runsProxy = (url: string) => unstable_doesMiddlewareMatch({ config, url });

const redirects = async () => (await nextConfig.redirects?.()) ?? [];
async function beforeFiles() {
  const rewrites = await nextConfig.rewrites?.();
  return Array.isArray(rewrites) ? [] : (rewrites?.beforeFiles ?? []);
}

// Where a rule sends this address, or null when the rule isn't for it.
function follower(url: string) {
  const { pathname, searchParams } = new URL(url, ORIGIN);
  const query = Object.fromEntries(searchParams);
  const request = { headers: {} } as unknown as Parameters<typeof matchHas>[0];
  return (rule: Rule) => {
    const params = getPathMatch(rule.source, { strict: true })(pathname);
    if (!params || !matchHas(request, query, rule.has, rule.missing)) return null;
    const to = prepareDestination({
      destination: rule.destination,
      params,
      query,
      appendParamsToQuery: false,
    }).parsedDestination;
    const search = new URLSearchParams(to.query as Record<string, string>).toString();
    // Another site's address keeps its host, so a rule that leaves this site never passes for one that stays.
    return `${to.origin ?? ""}${to.pathname}${search ? `?${search}` : ""}${to.hash ?? ""}`;
  };
}

export async function redirectOf(url: string) {
  const follow = follower(url);
  for (const rule of await redirects()) {
    const to = follow(rule);
    if (to) return { to, permanent: rule.permanent };
  }
}

// Next's order (proxy.md): next.config's redirects, then the proxy where its matcher runs it, then beforeFiles rewrites.
export async function route(
  url: string,
): Promise<{ status: number; to: string | null; proxy: boolean }> {
  const moved = await redirectOf(url);
  if (moved) return { status: moved.permanent ? 308 : 307, to: moved.to, proxy: false };
  if (runsProxy(url)) return { status: 200, to: null, proxy: true };
  const follow = follower(url);
  for (const rule of await beforeFiles()) {
    const to = follow(rule);
    if (to) return { status: 200, to, proxy: false };
  }
  return { status: 200, to: null, proxy: false };
}

// Vercel turns the rules into regexes with routing-utils: some of them, through the same converter as Next's adapter.
export async function vercelRouter(ours: (rule: { source: string }) => boolean) {
  const { convertRedirects, convertRewrites } = (await import(
    // @ts-expect-error: Next's bundled copy ships no types.
    "next/dist/compiled/@vercel/routing-utils/superstatic.js"
  )) as {
    convertRedirects: (rules: unknown[], code: number) => VercelRoute[];
    convertRewrites: (rules: unknown[], keys: string[]) => VercelRoute[];
  };
  const routes = [
    ...convertRedirects((await redirects()).filter(ours), 308),
    ...convertRewrites((await beforeFiles()).filter(ours), ["nextInternalLocale"]),
  ];
  const target = (path: string) => {
    for (const route of routes) {
      const match = new RegExp(route.src, "i").exec(path);
      const to = route.dest ?? route.headers?.Location;
      if (match && to) return to.replace(/\$(\d+)/g, (_, i: string) => match[Number(i)] ?? "");
    }
    return null;
  };
  return { routes, target };
}
