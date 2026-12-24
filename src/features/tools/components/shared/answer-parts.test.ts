import { describe, expect, it } from "vitest";
import { quoteOf } from "./answer-parts";

describe("quoteOf", () => {
  it("quotes the sentence around a found phrase", () => {
    expect(
      quoteOf("Hello there. We will send\nyou a check today. Bye.", ["send you a check"]),
    ).toBe("We will send you a check today.");
  });

  it("cuts a long sentence at both ends", () => {
    const words = "one two three four five six seven eight nine ten";
    expect(quoteOf(`${words} on Telegram ${words}`, ["Telegram"])).toBe(
      "… four five six seven eight nine ten on Telegram one two three four five six seven eight …",
    );
  });

  it("finds a phrase with a curled apostrophe, but not inside a longer word", () => {
    expect(quoteOf("Bring a cashier’s check", ["cashier's check"])).toBe("Bring a cashier’s check");
    expect(quoteOf("The kikoman job", ["kik"])).toBe("kik");
  });
});
