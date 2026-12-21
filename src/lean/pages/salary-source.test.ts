import { describe, expect, it } from "vitest";
import { ENABLED_LOCALES } from "@/i18n/config";
import { payAmountsFor } from "@/features/salaries/lib/amounts";
import { BR_NET_WORDS } from "@/features/salaries/lib/br-net-words";
import { ES_NET_WORDS } from "@/features/salaries/lib/es-net-words";
import { WEEK_42_WORDS } from "@/features/salaries/lib/local-words";
import { TEST_ASSETS } from "../assets";
import { renderSalaryAmount } from "./salary-amount";
import { paySourceFor } from "./salary-source";

const ON = new Date("2026-12-20T12:00:00Z");
const pick = (locale: (typeof ENABLED_LOCALES)[number], period: "hour" | "month" | "year") => {
  const found = payAmountsFor(locale).find((item) => item.period === period);
  if (!found) throw new Error(`no ${period} page in ${locale}`);
  return found;
};
// "14/12/2026" for "2026-12-14", as the calculators write their own date.
const dmy = (day: string) => day.split("-").reverse().join("/");

describe("a salary amount page's Updated and Source line", () => {
  it("dates and cites the table behind the figures, in the page's language", async () => {
    const line = async (
      locale: (typeof ENABLED_LOCALES)[number],
      period: "hour" | "month" | "year",
    ) =>
      /<p class=ps>.*?<\/p>/.exec(
        await renderSalaryAmount(locale, pick(locale, period), TEST_ASSETS, ON),
      )?.[0] ?? null;
    expect(await line("en", "hour")).toBe(
      "<p class=ps>Updated <time datetime=2026-12-14>Dec 14, 2026</time> · Source: <a href=https://www.irs.gov/irb/2025-45_IRB>IRS</a></p>",
    );
    expect(await line("fr", "month")).toContain("Mis à jour le <time datetime=2026-12-14>");
    expect(await line("fr", "month")).toContain("urssaf.fr");
    expect(await line("pt-BR", "month")).toContain("Receita Federal");
    expect(await line("pt-BR", "hour")).toContain("emc141");
    expect(await line("es", "year")).toContain("Fuente: Agencia Tributaria</p>");
    // A page that only converts pay has no table to date.
    expect(await line("fr", "hour")).toBeNull();
    expect(await line("es", "hour")).toBeNull();
    for (const period of ["hour", "month", "year"] as const) {
      if (payAmountsFor("de").some((item) => item.period === period))
        expect(await line("de", period)).toBeNull();
    }
  });

  it("uses the same day as the calculators' own Updated lines", () => {
    expect(BR_NET_WORDS.updated).toContain(
      dmy(paySourceFor("pt-BR", pick("pt-BR", "month"))!.checked),
    );
    expect(ES_NET_WORDS.updated).toContain(dmy(paySourceFor("es", pick("es", "year"))!.checked));
    expect(WEEK_42_WORDS.updated).toContain(
      dmy(paySourceFor("pt-BR", pick("pt-BR", "hour"))!.checked),
    );
  });
});
