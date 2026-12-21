import { describe, expect, it } from "vitest";
import { LOGIN_VARIANTS, loginHeading } from "@/features/account/components/login-heading";
import { englishMessages } from "@/i18n/messages";
import { loginTitle } from "./login-screen";

const { boardSignIn, login } = englishMessages();

describe("the sign-in page in English", () => {
  const named = LOGIN_VARIANTS.filter((variant) => variant !== "alert");
  it.each([null, ...named])("heads the %s variant as loginHeading() does", (variant) => {
    for (const trial of [true, false]) {
      expect(loginTitle(login.heading, variant, trial)).toBe(loginHeading(variant, trial));
    }
  });

  it("heads the alert variant in the board's own words", () => {
    expect(boardSignIn.alertTitle).toBe(loginHeading("alert", true));
  });
});
