import { describe, expect, it } from "vitest";
import { formatFor } from "@/i18n/intl";
import { relativeTimeIn } from "./relative-time";

const NOW = Date.UTC(2026, 10, 6, 12, 0, 0);
const MINUTE = 60_000;
const ago = (timestamp: number) => relativeTimeIn(formatFor("en"), "just now", timestamp, NOW);

describe("relativeTimeIn", () => {
  it("says just now for the last few seconds and for future times", () => {
    expect(ago(NOW - 10_000)).toBe("just now");
    expect(ago(NOW + 5 * MINUTE)).toBe("just now");
    expect(ago(Number.NaN)).toBe("just now");
  });

  it("rounds down to the largest whole unit", () => {
    expect(ago(NOW - 50_000)).toBe("1 minute ago");
    expect(ago(NOW - 12 * MINUTE)).toBe("12 minutes ago");
    expect(ago(NOW - 119 * MINUTE)).toBe("1 hour ago");
    expect(ago(NOW - 30 * 60 * MINUTE)).toBe("yesterday");
    expect(ago(NOW - 10 * 24 * 60 * MINUTE)).toBe("last week");
    expect(ago(NOW - 400 * 24 * 60 * MINUTE)).toBe("last year");
  });
});
