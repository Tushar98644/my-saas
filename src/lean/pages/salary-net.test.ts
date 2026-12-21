import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { BR_NET_SLUG } from "@/features/salaries/lib/br-net-words";
import { resetEnvForTests } from "@/lib/env";
import { SEO_LIMITS } from "@/lib/seo/limits";
import { TEST_ASSETS } from "../assets";
import { isLeanPath } from "../paths";
import { headTags, ORIGIN, siteLinks, visibleText } from "../testing";
import { payPageFile } from "./salary-parts";
import { renderSalaryNet, SALARY_NET_PATH, salaryNetMeta } from "./salary-net";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

describe("Brazil's salário líquido calculator", () => {
  it("has a Portuguese title and description with the year, in Portuguese alone", async () => {
    const html = await renderSalaryNet(TEST_ASSETS);
    const tags = headTags(html);
    expect(tags).toContainEqual(["title", "Calculadora de salário líquido 2026: INSS e IR"]);
    expect(tags).toContainEqual(["canonical", `${ORIGIN}/pt-br${SALARY_NET_PATH}`]);
    expect(tags.some(([name]) => name?.startsWith("alternate:"))).toBe(false);
    expect(html).toMatch(/<html lang=pt-BR>/);
    const { title, description } = salaryNetMeta();
    expect(title.length).toBeLessThanOrEqual(SEO_LIMITS.title);
    expect(description.length, description).toBeGreaterThanOrEqual(SEO_LIMITS.description.min);
    expect(description.length, description).toBeLessThanOrEqual(SEO_LIMITS.description.max);
    expect(description).toContain("R$ 3.000 brutos dão R$ 2.751,40");
  });

  it("prints the R$ 3.000 example before the script runs, and the 2026 tables", async () => {
    const html = await renderSalaryNet(TEST_ASSETS);
    const text = visibleText(html);
    expect(text).toContain(
      "Salário bruto R$ 3.000,00 INSS R$ 248,60 Imposto de renda (IRRF) R$ 0,00 Outros descontos R$ 0,00 Salário líquido R$ 2.751,40",
    );
    expect(text).toContain(
      "INSS: 7,5% de R$ 1.621,00 + 9% de R$ 1.281,84 + 12% de R$ 97,16 = R$ 248,60.",
    );
    expect(text).toContain("Salário líquido: R$ 3.000 − R$ 248,60 = R$ 2.751,40.");
    // The table: R$ 6.000 pays R$ 641,51 of INSS and R$ 385,10 of IR after the 2026 reduction.
    expect(text).toContain("R$ 6.000 R$ 641,51 R$ 385,10 R$ 4.973,39");
    expect(text).toContain("R$ 1.621 (salário mínimo)");
    expect(text).toContain("de R$ 4.354,28 até R$ 8.475,55 14%");
    expect(text).toContain("acima de R$ 4.664,68 27,5% R$ 908,73");
    expect(text).toContain("O teto é R$ 8.475,55, e o desconto máximo, R$ 988,09.");
    expect(text).toContain("redução de R$ 978,62 − 0,133145 × salário");
    expect(html).toContain(`<script type=module src=${TEST_ASSETS.scripts.brNet}>`);
    expect(html).toContain("<form id=sl");
  });

  it("links the monthly pages, the hub, the 42-hour guide and its sources", async () => {
    const html = await renderSalaryNet(TEST_ASSETS);
    const page = new URL(`/pt-br${SALARY_NET_PATH}`, ORIGIN);
    const paths = siteLinks(html, page).map((url) => url.pathname);
    for (const path of [
      "/pt-br/salary-to-hourly-calculator",
      "/pt-br/salary-to-hourly-calculator/1621-a-month",
      "/pt-br/salary-to-hourly-calculator/6000-a-month",
      "/pt-br/salary-to-hourly-calculator/10000-a-month",
      "/pt-br/salary-to-hourly-calculator/jornada-42-horas",
    ])
      expect(paths).toContain(path);
    expect(html).toContain(
      "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15270.htm",
    );
    expect(isLeanPath(`/pt-br${SALARY_NET_PATH}`)).toBe(true);
    expect(payPageFile("pt-BR", BR_NET_SLUG)).toBe(
      "_l/p/pt-br/salary/calculadora-salario-liquido.html",
    );
  });
});
