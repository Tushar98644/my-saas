// Starts a light page in the browser: the printed HTML becomes the live page.
import "@/instrumentation-client";
import type { ComponentChild } from "preact";
import { hydrate } from "preact";
import { reloadForStaleBuild } from "@/lib/observability/stale-build";
import { whileAdopting } from "./shims/react";
import { unpack, type Components } from "./tree";

// A tab left open across a deploy asks for a chunk that is gone: it reloads once instead.
window.addEventListener("unhandledrejection", ({ reason }) => void reloadForStaleBuild(reason));

export const DATA_ID = "page-data";

export function start(components: Components): void {
  const data = document.getElementById(DATA_ID);
  if (!data?.textContent) return;
  const { params, tree } = JSON.parse(data.textContent) as { params: object; tree: unknown };
  // The body becomes the page's own, so nothing else may stand in it.
  data.remove();
  Object.assign(globalThis, { lightAddress: () => ({ path: window.location.pathname, params }) });
  whileAdopting(() => hydrate(unpack(tree, components) as ComponentChild, document.body));
}
