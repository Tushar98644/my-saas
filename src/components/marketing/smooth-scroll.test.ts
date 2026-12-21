import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { startSmoothScroll } from "./smooth-scroll";

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");

// Only what the click handler asks of a clicked element.
class FakeElement {
  constructor(private readonly link: boolean) {}
  closest() {
    return this.link ? this : null;
  }
}

type Click = (event: { target: unknown }) => void;

function browser({ reduce = false, coarse = false }: { reduce?: boolean; coarse?: boolean }) {
  const dataset: Record<string, string | undefined> = {};
  const clicks = new Set<Click>();
  vi.stubGlobal("window", {
    scrollY: 2492,
    matchMedia: (query: string) => ({
      matches: query.includes("reduce") ? reduce : query.includes("coarse") ? coarse : false,
    }),
  });
  vi.stubGlobal("document", {
    documentElement: { dataset },
    addEventListener: (_type: string, listener: Click) => clicks.add(listener),
    removeEventListener: (_type: string, listener: Click) => clicks.delete(listener),
  });
  vi.stubGlobal("Element", FakeElement);
  const click = (link: boolean) => {
    for (const listener of clicks) listener({ target: new FakeElement(link) });
  };
  return { dataset, clicks, click };
}

function fakeLenis() {
  const made: unknown[] = [];
  const destroy = vi.fn();
  const scrollTo = vi.fn();
  const state = { isScrolling: false as false | "native" | "smooth" };
  class Lenis {
    constructor(options: unknown) {
      made.push(options);
    }
    get isScrolling() {
      return state.isScrolling;
    }
    destroy = destroy;
    scrollTo = scrollTo;
  }
  const load = vi.fn(async () => ({ default: Lenis }) as unknown as typeof import("lenis"));
  return { load, made, destroy, scrollTo, state };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("startSmoothScroll", () => {
  it("never loads Lenis on a touch screen and smooths in-page links with CSS instead", () => {
    const { dataset } = browser({ coarse: true });
    const { load } = fakeLenis();
    const stop = startSmoothScroll(load);
    expect(load).not.toHaveBeenCalled();
    expect(dataset.scrollBehavior).toBe("smooth");
    stop();
    expect(dataset.scrollBehavior).toBeUndefined();
  });

  it("does nothing for people who ask for less motion", () => {
    const { dataset } = browser({ reduce: true, coarse: true });
    const { load } = fakeLenis();
    startSmoothScroll(load)();
    expect(load).not.toHaveBeenCalled();
    expect(dataset.scrollBehavior).toBeUndefined();
  });

  it("starts Lenis with smooth anchors for a mouse or trackpad, and stops it on the way out", async () => {
    const { dataset, clicks } = browser({});
    const { load, made, destroy } = fakeLenis();
    const stop = startSmoothScroll(load);
    expect(load).toHaveBeenCalledOnce();
    await vi.waitFor(() => expect(made).toHaveLength(1));
    expect(made[0]).toMatchObject({ anchors: true, autoRaf: true });
    expect(dataset.scrollBehavior).toBeUndefined();
    stop();
    expect(destroy).toHaveBeenCalledOnce();
    expect(clicks.size).toBe(0);
  });

  it("takes the page's real scroll before Lenis aims at an in-page link", async () => {
    const { click } = browser({});
    const { load, made, scrollTo, state } = fakeLenis();
    startSmoothScroll(load);
    await vi.waitFor(() => expect(made).toHaveLength(1));

    click(false);
    expect(scrollTo).not.toHaveBeenCalled();
    click(true);
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith(2492, { immediate: true });

    // Mid-glide Lenis already knows where the page is.
    state.isScrolling = "smooth";
    click(true);
    expect(scrollTo).toHaveBeenCalledOnce();
  });

  it("doesn't start Lenis when the page is left before it loads", async () => {
    const { clicks } = browser({});
    const { load, made } = fakeLenis();
    startSmoothScroll(load)();
    await Promise.resolve();
    await Promise.resolve();
    expect(made).toHaveLength(0);
    expect(clicks.size).toBe(0);
  });
});

describe("home page styles", () => {
  it("ships Lenis's rules in the global stylesheet, not a stylesheet of the home page's own", () => {
    const css = read("../../app/globals.css");
    expect(read("./smooth-scroll.tsx")).not.toContain("lenis.css");
    expect(css).toMatch(/html\.lenis,\s*html\.lenis body\s*\{\s*height: auto;/);
    expect(css).toMatch(/\.lenis\.lenis-smooth iframe\s*\{\s*pointer-events: none;/);
    expect(css).toMatch(
      /@media \(pointer: coarse\) and \(prefers-reduced-motion: no-preference\) \{\s*html\[data-scroll-behavior="smooth"\] \{\s*scroll-behavior: smooth;/,
    );
  });
});
