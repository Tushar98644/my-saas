import { describe, expect, it } from "vitest";
import { shownStep } from "./sign-in-rules";

describe("the step the sign-in form shows", () => {
  it("is the code step at once, while the first code is still on its way", () => {
    expect(shownStep("email", "send")).toBe("code");
  });

  it("is the email step again once that send was refused", () => {
    expect(shownStep("email", null)).toBe("email");
  });

  it("stays the code step while a new code or the sign-in is on its way", () => {
    expect(shownStep("code", "resend")).toBe("code");
    expect(shownStep("code", "verify")).toBe("code");
    expect(shownStep("code", null)).toBe("code");
  });
});
