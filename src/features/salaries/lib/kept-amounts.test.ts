import { describe, expect, it } from "vitest";
import { ENABLED_LOCALES, localeSegment } from "@/i18n/config";
import { SALARY_AMOUNT_ROUTE } from "@/lean/paths";
import { redirectOf, vercelRouter } from "@/lean/routing-testing";
import { PAY_AMOUNTS, payAmountPath, payAmountsFor } from "./amounts";

const hubOf = (segment: string) => `${segment === "en" ? "" : `/${segment}`}${SALARY_AMOUNT_ROUTE}`;

describe("salary amounts with no page", () => {
  it("go to the calculator in the same language for good, in one step", async () => {
    const { target } = await vercelRouter(({ source }) => source.includes(SALARY_AMOUNT_ROUTE));
    for (const locale of ENABLED_LOCALES) {
      const hub = hubOf(localeSegment(locale));
      const kept = payAmountsFor(locale).map(({ slug }) => slug);
      for (const slug of kept) {
        expect(await redirectOf(`${hub}/${slug}`), slug).toBeUndefined();
        expect(target(`${hub}/${slug}`), slug).toMatch(new RegExp(`/${slug}\\.html$`));
      }
      const gone = ["22000-a-year", "48001-a-year", "6-an-hour", "250-an-hour", "1250-a-month"];
      for (const slug of gone) {
        expect(kept).not.toContain(slug);
        expect(await redirectOf(`${hub}/${slug}`)).toEqual({ to: hub, permanent: true });
        expect(target(`${hub}/${slug}`)).toBe(hub);
      }
    }
    expect(await redirectOf("/es/salary-to-hourly-calculator/calculadora-sueldo-neto")).toBe(
      undefined,
    );
  });

  it("never leave a language with an hour or a year English lacks", () => {
    const english = new Set(PAY_AMOUNTS.map(({ slug }) => slug));
    for (const locale of ENABLED_LOCALES)
      for (const { slug, period } of payAmountsFor(locale))
        if (period !== "month") expect(english.has(slug), `${locale} ${slug}`).toBe(true);
    expect(english.has("82000-a-year")).toBe(true);
    expect(payAmountPath("82000-a-year")).toBe("/salary-to-hourly-calculator/82000-a-year");
  });
});
