import { describe, expect, it } from "vitest";
import { extensionAccess } from "./plan";

describe("Otto for Chrome's plan rules", () => {
  it("gives every plan the badge, Save and Tailor, Letter only where the app does, and Fill on Pro and Max", () => {
    expect(extensionAccess("free")).toEqual({
      badge: true,
      save: true,
      tailor: true,
      letter: false,
      fill: false,
    });
    expect(extensionAccess("pro")).toEqual({
      badge: true,
      save: true,
      tailor: true,
      letter: true,
      fill: true,
    });
    expect(extensionAccess("max")).toEqual({
      badge: true,
      save: true,
      tailor: true,
      letter: true,
      fill: true,
    });
  });
});
