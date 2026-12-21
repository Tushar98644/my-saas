import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { useWiderCount, widerWorthIt } from "./use-wider-count";

function Count() {
  return <p>{String(useWiderCount(null, null, null, false))}</p>;
}

describe("useWiderCount", () => {
  // The app has no QueryClientProvider, so the hook must bring its own client or the Jobs page fails to render.
  it("renders with no QueryClientProvider above it", () => {
    expect(renderToStaticMarkup(<Count />)).toBe("<p>null</p>");
  });
});

describe("widerWorthIt", () => {
  it("offers anywhere only at twice as many and 20 more", () => {
    expect(widerWorthIt(63, 728)).toBe(true);
    expect(widerWorthIt(100, 200)).toBe(true);
    expect(widerWorthIt(100, 199)).toBe(false);
    expect(widerWorthIt(10, 25)).toBe(false);
  });
});
