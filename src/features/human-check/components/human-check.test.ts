import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { HumanCheck } from "@/lib/api/types";
import { HumanCheckDialog, passCheck } from "./human-check";

type Shown = ReactElement<{ check: HumanCheck; onEnd: (token: string | null) => void }>;
const shown = vi.hoisted(() => [] as unknown[]);
const unmount = vi.hoisted(() => vi.fn());
vi.mock("react-dom/client", () => ({
  createRoot: () => ({ render: (element: unknown) => shown.push(element), unmount }),
}));

const check = (action: string): HumanCheck => ({
  siteKey: "site",
  action,
  words: { title: "One quick check", text: "Show us", cancel: "Not now", failed: "No luck" },
});
const dialog = (index: number) => (shown[index] as Shown).props;
const settle = () => new Promise((resolve) => setTimeout(resolve));
const remove = vi.fn();

beforeEach(() => {
  shown.length = 0;
  vi.stubGlobal("document", {
    createElement: () => ({ remove }),
    body: { appendChild: (host: unknown) => host },
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("passCheck", () => {
  it("shows one check at a time, and takes each away with its answer", async () => {
    const first = passCheck(check("import"));
    const second = passCheck(check("guest-jobs"));
    await settle();
    expect(shown).toHaveLength(1);
    dialog(0).onEnd("proof");
    await expect(first).resolves.toBe("proof");
    expect(unmount).toHaveBeenCalledOnce();
    expect(remove).toHaveBeenCalledOnce();
    await settle();
    expect(dialog(1).check.action).toBe("guest-jobs");
    dialog(1).onEnd(null);
    await expect(second).resolves.toBeNull();
  });
});

describe("HumanCheckDialog", () => {
  it("has a name, a reason and a way out in the words it was given", () => {
    const html = renderToStaticMarkup(
      createElement(HumanCheckDialog, { check: check("import"), onEnd: () => {} }),
    );
    expect(html).toMatch(
      /<dialog aria-labelledby="(.+?)" aria-describedby="(.+?)".*id="\1".*id="\2"/,
    );
    for (const words of ["One quick check", "Show us", ">Not now<"]) expect(html).toContain(words);
    expect(html).not.toContain("No luck");
  });
});
