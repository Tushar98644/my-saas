import { describe, expect, it } from "vitest";
import {
  afterError,
  cardSource,
  FIRST_TRY,
  gaveUp,
  loadedBroken,
  previewSrc,
  tryAgain,
  type ImageTry,
} from "./format-image-sources";

function triesUntilGivingUp(start: ImageTry, source: (tried: ImageTry) => unknown): unknown[] {
  const seen: unknown[] = [];
  for (let tried = start; !gaveUp(tried); tried = afterError(tried)) seen.push(source(tried));
  return seen;
}

describe("the preview dialog's sharp page", () => {
  it("asks for the 1200 px file, the same file past the cache, then the 800 px file", () => {
    expect(triesUntilGivingUp(FIRST_TRY, (tried) => previewSrc("modern", tried))).toEqual([
      "/formats/modern-1200.webp?v=1",
      "/formats/modern-1200.webp?v=1&retry=1",
      "/formats/modern-800.webp?v=1",
    ]);
  });

  it("gives up after three failures", () => {
    const failed = afterError(afterError(afterError(FIRST_TRY)));
    expect(gaveUp(failed)).toBe(true);
    expect(previewSrc("modern", failed)).toBeNull();
  });

  it("asks again past every cache after Try again, never reusing a failed address", () => {
    const first = triesUntilGivingUp(FIRST_TRY, (tried) => previewSrc("classic", tried));
    const again = tryAgain(afterError(afterError(afterError(FIRST_TRY))));
    expect(again).toEqual({ attempt: 0, round: 1 });
    const second = triesUntilGivingUp(again, (tried) => previewSrc("classic", tried));
    expect(second).toEqual([
      "/formats/classic-1200.webp?v=1&retry=3",
      "/formats/classic-1200.webp?v=1&retry=4",
      "/formats/classic-800.webp?v=1&retry=5",
    ]);
    expect(new Set([...first, ...second]).size).toBe(6);
  });
});

describe("a card's picture", () => {
  it("offers every width first, the same widths past the cache next, then one 800 px file", () => {
    const [first, retried, fallback] = triesUntilGivingUp(FIRST_TRY, (tried) =>
      cardSource("compact", tried),
    );
    expect(first).toEqual({
      src: "/formats/compact-1200.webp?v=1",
      srcSet:
        "/formats/compact-400.webp?v=1 400w, /formats/compact-600.webp?v=1 600w, /formats/compact-800.webp?v=1 800w, /formats/compact-1200.webp?v=1 1200w",
    });
    expect(retried).toMatchObject({ src: "/formats/compact-1200.webp?v=1&retry=1" });
    expect((retried as { srcSet: string }).srcSet.split(", ")).toEqual([
      "/formats/compact-400.webp?v=1&retry=1 400w",
      "/formats/compact-600.webp?v=1&retry=1 600w",
      "/formats/compact-800.webp?v=1&retry=1 800w",
      "/formats/compact-1200.webp?v=1&retry=1 1200w",
    ]);
    expect(fallback).toEqual({ src: "/formats/compact-800.webp?v=1" });
    expect(cardSource("compact", afterError(afterError(afterError(FIRST_TRY))))).toBeNull();
  });
});

describe("loadedBroken", () => {
  it("spots a picture that failed before anyone listened", () => {
    expect(loadedBroken({ complete: true, naturalWidth: 0 })).toBe(true);
  });

  it("leaves loaded and still-loading pictures alone", () => {
    expect(loadedBroken({ complete: true, naturalWidth: 1200 })).toBe(false);
    expect(loadedBroken({ complete: false, naturalWidth: 0 })).toBe(false);
  });
});
