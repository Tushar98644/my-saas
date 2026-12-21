import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { resetEnvForTests } from "@/lib/env";
import { TEST_ASSETS } from "../assets";
import { headTags, ORIGIN, siteLinks, visibleText } from "../testing";
import { payPageFile } from "./salary-parts";
import { renderSalaryWeek, SALARY_WEEK_PATH, SALARY_WEEK_SLUG } from "./salary-week";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

const ON = new Date("2026-12-20T12:00:00Z");

describe("Brazil's 42-hour week guide", () => {
  it("answers how to work out the hourly pay on the divisor 210, in Portuguese alone", async () => {
    const html = await renderSalaryWeek(TEST_ASSETS, ON);
    const tags = headTags(html);
    expect(tags).toContainEqual(["title", "Valor da hora com jornada de 42 horas: divisor 210"]);
    expect(tags).toContainEqual(["canonical", `${ORIGIN}/pt-br${SALARY_WEEK_PATH}`]);
    expect(tags.some(([name]) => name?.startsWith("alternate:"))).toBe(false);
    expect(html).toMatch(/<html lang=pt-BR>/);
    const text = visibleText(html);
    // R$ 3.000 ÷ 220, 210 and 200; overtime at 50% on 210; the minimum wage ÷ 210.
    expect(text).toContain(
      "Um salário de R$ 3.000 dá R$ 14,29 por hora, contra R$ 13,64 com o divisor 220",
    );
    expect(text).toContain("R$ 14,29 × 1,5 = R$ 21,43");
    expect(text).toContain("R$ 1.621 (salário mínimo de 2026) R$ 7,37 R$ 7,72 R$ 8,11");
    expect(text).toContain("42 horas (a partir de 16/12/2026) regra atual");
  });

  it("links the calculator, the monthly amounts and its sources", async () => {
    const html = await renderSalaryWeek(TEST_ASSETS, ON);
    const page = new URL(`/pt-br${SALARY_WEEK_PATH}`, ORIGIN);
    const paths = siteLinks(html, page).map((url) => url.pathname);
    expect(paths).toContain("/pt-br/salary-to-hourly-calculator");
    expect(paths).toContain("/pt-br/salary-to-hourly-calculator/1621-a-month");
    expect(paths).toContain("/pt-br/salary-to-hourly-calculator/10000-a-month");
    expect(html).toContain(
      "https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc141.htm",
    );
    expect(payPageFile("pt-BR", SALARY_WEEK_SLUG)).toBe("_l/p/pt-br/salary/jornada-42-horas.html");
  });
});
