import { describe, expect, it } from "vitest";
import { emptyWorkProfile } from "@/features/eligibility/lib/profile";
import { NO_CHOICE } from "@/features/jobs/lib/feed/types";
import { firstPlaceChoice, firstPlaceGuess } from "./first-matches-place";

const profile = (country: string) => ({ ...emptyWorkProfile(), country });

describe("first visit place line", () => {
  it("starts from the saved country, then settings, Otto's guess and the time zone", () => {
    const base = { choice: NO_CHOICE, guess: null, timeZoneCountry: "FR" };
    expect(firstPlaceGuess({ ...base, savedPlace: "c:CA", profile: profile("US") }).country).toBe(
      "CA",
    );
    expect(firstPlaceGuess({ ...base, savedPlace: "g:eu", profile: profile("DE") }).country).toBe(
      "DE",
    );
    expect(
      firstPlaceGuess({
        ...base,
        savedPlace: "anywhere",
        profile: profile(""),
        guess: { country: "BR", from: "resume", region: null },
      }).country,
    ).toBe("BR");
    expect(firstPlaceGuess({ ...base, savedPlace: "anywhere", profile: null }).country).toBe("FR");
    expect(
      firstPlaceGuess({
        ...base,
        choice: { ...NO_CHOICE, place: "anywhere", remote: true },
        savedPlace: "anywhere",
        profile: profile("US"),
      }),
    ).toEqual({ country: "", remote: true });
  });

  it("saves a place only when it differs from the saved search", () => {
    expect(firstPlaceChoice(NO_CHOICE, "c:US", { country: "US", remote: false })).toBeNull();
    expect(firstPlaceChoice(NO_CHOICE, "c:US", { country: "GB", remote: false })).toEqual({
      ...NO_CHOICE,
      place: "c:GB",
    });
    expect(firstPlaceChoice(NO_CHOICE, "c:US", { country: "US", remote: true })).toEqual({
      ...NO_CHOICE,
      place: "c:US",
      remote: true,
    });
    expect(firstPlaceChoice(NO_CHOICE, "c:US", { country: "", remote: false })).toEqual({
      ...NO_CHOICE,
      place: "anywhere",
    });
  });
});
