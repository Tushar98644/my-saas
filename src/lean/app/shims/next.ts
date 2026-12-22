// next/link, next/navigation and next/dynamic for the light pages: every link and jump is a normal page load.
import { createElement, lazy, Suspense, useMemo, useState, useEffect } from "react";
import type { ComponentProps, ComponentType } from "react";
import { useSyncExternalStore } from "./react";

// Set by the printer (../server.tsx) for the page in hand, and in the browser by ../client.ts.
type Address = { path: string; params: Record<string, string> };
const address = (): Address =>
  (globalThis as { lightAddress?: () => Address }).lightAddress?.() ?? { path: "/", params: {} };
const still = () => () => {};

const LINK_ONLY = ["prefetch", "replace", "scroll", "shallow", "locale", "passHref", "onNavigate"];
export function Link(props: ComponentProps<"a">) {
  const own = Object.entries(props).filter(([name]) => !LINK_ONLY.includes(name));
  return createElement("a", Object.fromEntries(own));
}

export const usePathname = (): string => address().path;

const EMPTY = "";
export function useSearchParams(): URLSearchParams {
  const search = useSyncExternalStore(
    still,
    () => window.location.search,
    () => EMPTY,
  );
  return useMemo(() => new URLSearchParams(search), [search]);
}

// Shown in this document where it can be (../switch.ts).
const here = (href: string, kind: "push" | "replace") =>
  (globalThis as { lightGo?: (href: string, kind: string) => boolean }).lightGo?.(href, kind);
const router = {
  push: (href: string) => void (here(href, "push") || window.location.assign(href)),
  replace: (href: string) => void (here(href, "replace") || window.location.replace(href)),
  refresh: () => window.location.reload(),
  back: () => window.history.back(),
  forward: () => window.history.forward(),
  prefetch: () => {},
};
export const useRouter = () => router;
export const useParams = () => address().params;

export class NotFound extends Error {}
export function notFound(): never {
  throw new NotFound("not found");
}
export function redirect(href: string): never {
  throw new Error(`light pages can't redirect (to ${href})`);
}

type Load<P> = () => Promise<ComponentType<P> | { default: ComponentType<P> }>;
export function dynamic<P extends object>(
  load: Load<P>,
  options: { ssr?: boolean; loading?: ComponentType } = {},
) {
  const Loaded = lazy(async () => {
    const found = await load();
    return "default" in found ? found : { default: found };
  }) as unknown as ComponentType<P>;
  // Drawn once the page is the browser's: the printed HTML holds what stands in for it.
  return function Dynamic(props: P) {
    const [here, setHere] = useState(false);
    useEffect(() => setHere(true), []);
    const waiting = options.loading ? createElement(options.loading) : null;
    if (!here) return waiting;
    return createElement(Suspense, { fallback: waiting }, createElement(Loaded, props));
  };
}
export default Link;
