import { describe, expect, it } from "vitest";
import { decimalMarkOf, parseAmount } from "./parse-amount";

describe("parseAmount", () => {
  it("reads grouped and symbol-led amounts, and rejects empty or zero", () => {
    expect(parseAmount("52,000")).toBe(52_000);
    expect(parseAmount("$ 62 400.50")).toBe(62_400.5);
    expect(parseAmount("")).toBeNull();
    expect(parseAmount("0")).toBeNull();
    expect(parseAmount("abc")).toBeNull();
    expect(parseAmount("52.000,50 €", ",")).toBe(52_000.5);
  });

  it("takes the decimal mark from the language", () => {
    expect(decimalMarkOf("en-US")).toBe(".");
    expect(decimalMarkOf("de-DE")).toBe(",");
  });
});
