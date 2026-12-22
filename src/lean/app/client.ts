// Starts a light page in the browser: the printed HTML becomes the live page.
import "@/instrumentation-client";
import type { ComponentChild } from "preact";
import { hydrate, render } from "preact";
import { reloadForStaleBuild } from "@/lib/observability/stale-build";
import { settling, whileAdopting } from "./shims/react";
import { startSwitching } from "./switch";
import { unpack, type Components } from "./tree";

// A tab left open across a deploy asks for a chunk that is gone: it reloads once instead.
window.addEventListener("unhandledrejection", ({ reason }) => void reloadForStaleBuild(reason));

export const DATA_ID = "page-data";

// Every page's components, by its script's address: a script runs once, its page may be shown again.
const tables = new Map<string, Components>();
export const tableOf = (script: string) => tables.get(script);

export function adopt(components: Components, text: string): void {
  const { params, me, tree } = JSON.parse(text) as Record<"params" | "me" | "tree", object>;
  Object.assign(globalThis, {
    lightAddress: () => ({ path: window.location.pathname, params }),
    lightSignedOut: me,
  });
  settling(() =>
    whileAdopting(() => hydrate(unpack(tree, components) as ComponentChild, document.body)),
  );
}

export const unmount = () => render(null, document.body);

let started = false;
// Called by each page's script as it runs: the first one is this document's own page, the rest wait for ./switch.ts.
export function start(components: Components, script: string): void {
  tables.set(new URL(script).href, components);
  if (started) return;
  started = true;
  startSwitching();
  const data = document.getElementById(DATA_ID);
  if (!data?.textContent) return;
  // The body becomes the page's own, so nothing else may stand in it.
  data.remove();
  adopt(components, data.textContent);
}
