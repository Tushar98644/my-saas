import { describe, expect, it } from "vitest";
import { emailCardShows } from "./email-updates";
import { expectedUpdates, type EmailUpdatesData } from "./use-email-updates";

const OPEN: EmailUpdatesData = {
  optedIn: false,
  promptOpen: true,
  newAccount: false,
  emailAvailable: true,
};

describe("the email updates card", () => {
  it("asks a few days after sign-up, or sooner once matches are on screen, never on day 0 before them", () => {
    expect(emailCardShows(OPEN, false)).toBe(true);
    expect(emailCardShows({ ...OPEN, newAccount: true }, false)).toBe(false);
    expect(emailCardShows({ ...OPEN, newAccount: true }, true)).toBe(true);
  });

  it("never asks once answered, closed, or when email is off", () => {
    expect(emailCardShows({ ...OPEN, optedIn: true }, true)).toBe(false);
    expect(emailCardShows({ ...OPEN, promptOpen: false }, true)).toBe(false);
    expect(emailCardShows({ ...OPEN, emailAvailable: false }, true)).toBe(false);
    expect(emailCardShows(undefined, true)).toBe(false);
  });

  it("moves at once: Yes turns it on, Not now closes it, the switch turns it off", () => {
    expect(expectedUpdates(OPEN, { optIn: true, source: "card" })).toMatchObject({
      optedIn: true,
      promptOpen: false,
    });
    expect(expectedUpdates(OPEN, { closePrompt: true })).toMatchObject({
      optedIn: false,
      promptOpen: false,
    });
    expect(expectedUpdates({ ...OPEN, optedIn: true }, { optIn: false }).optedIn).toBe(false);
  });
});
