import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { LABOR_KINDS } from "@/features/salaries/lib/br-labor-form";
import { BR_LABOR_SLUG } from "@/features/salaries/lib/br-labor-words";
import { resetEnvForTests } from "@/lib/env";
import { SEO_LIMITS } from "@/lib/seo/limits";
import { TEST_ASSETS } from "../assets";
import { isLeanPath } from "../paths";
import { headTags, ORIGIN, siteLinks, visibleText } from "../testing";
import { renderSalaryLabor, salaryLaborMeta, salaryLaborPath } from "./salary-br-labor";
import { payPageFile } from "./salary-parts";

// A day on the 42-hour week (EC 141/2026), so the overtime page divides by 210.
const ON = new Date("2026-12-16T12:00:00Z");
const render = (kind: (typeof LABOR_KINDS)[number]) => renderSalaryLabor(kind, TEST_ASSETS, ON);

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

describe("Brazil's labour calculators", () => {
  it("have Portuguese titles and descriptions in the search limits, in Portuguese alone", async () => {
    for (const kind of LABOR_KINDS) {
      const html = await render(kind);
      const tags = headTags(html);
      const { title, description } = salaryLaborMeta(kind, ON);
      expect(tags).toContainEqual(["title", title]);
      expect(tags).toContainEqual(["canonical", `${ORIGIN}/pt-br${salaryLaborPath(kind)}`]);
      expect(tags.some(([name]) => name?.startsWith("alternate:"))).toBe(false);
      expect(html).toMatch(/<html lang=pt-BR>/);
      expect(title.length, title).toBeLessThanOrEqual(SEO_LIMITS.title);
      expect(title).toContain("2026");
      expect(description.length, description).toBeGreaterThanOrEqual(SEO_LIMITS.description.min);
      expect(description.length, description).toBeLessThanOrEqual(SEO_LIMITS.description.max);
      expect(description).not.toMatch(/\{\w+\}/);
      expect(html).toContain(`<script type=module src=${TEST_ASSETS.scripts.brLabor}>`);
      expect(visibleText(html)).not.toMatch(/\{\w+\}/);
    }
  });

  it("print each example before the script runs", async () => {
    const text = async (kind: (typeof LABOR_KINDS)[number]) =>
      visibleText(await render(kind)).replace(/\u00a0/g, " ");
    const rescisao = await text("rescisao");
    expect(rescisao).toContain(
      "Saldo de salário R$ 1.500,00 Aviso prévio indenizado R$ 3.600,00 13º proporcional R$ 2.000,00",
    );
    expect(rescisao).toContain("Total líquido da rescisão R$ 8.831,81");
    expect(rescisao).toContain("30 + 3 × 2 = 36 dias");
    expect(rescisao).toContain("Pedido de demissão Justa causa Acordo");
    const ferias = await text("ferias");
    expect(ferias).toContain(
      "INSS R$ 368,60 Imposto de renda (IRRF) R$ 0,00 Férias líquidas R$ 3.631,40",
    );
    expect(ferias).toContain("R$ 3.784,31 líquidos");
    const horaExtra = await text("hora-extra");
    expect(horaExtra).toContain("Valor da hora: R$ 3.000 ÷ 210 = R$ 14,29");
    expect(horaExtra).toContain("Horas extras a 50% R$ 214,29");
    const fgts = await text("fgts");
    expect(fgts).toContain("Saldo estimado com juros R$ 3.243,77");
    expect(fgts).toContain("de R$ 1.000,01 até R$ 5.000,00 30% R$ 150,00");
    expect(fgts).toContain("acima de R$ 20.000,00 5% R$ 2.900,00");
    const decimo = await text("decimo-terceiro");
    expect(decimo).toContain("1ª parcela (até 30/11) R$ 1.500,00");
    expect(decimo).toContain("2ª parcela (até 20/12) R$ 1.251,40");
    expect(decimo).toContain("menos a redução de R$ 179,75 = R$ 385,10");
  });

  it("link each other, the net pay calculator, the hub and their sources, and stay small", async () => {
    for (const kind of LABOR_KINDS) {
      const html = await render(kind);
      const page = new URL(`/pt-br${salaryLaborPath(kind)}`, ORIGIN);
      const paths = siteLinks(html, page).map((url) => url.pathname);
      for (const other of LABOR_KINDS.filter((k) => k !== kind))
        expect(paths).toContain(`/pt-br${salaryLaborPath(other)}`);
      expect(paths).toContain("/pt-br/salary-to-hourly-calculator/calculadora-salario-liquido");
      expect(paths).toContain("/pt-br/salary-to-hourly-calculator");
      expect(html).toContain("https://www.planalto.gov.br/");
      expect(isLeanPath(`/pt-br${salaryLaborPath(kind)}`)).toBe(true);
      expect(payPageFile("pt-BR", BR_LABOR_SLUG[kind])).toBe(
        `_l/p/pt-br/salary/calculadora-${kind}.html`,
      );
      expect(Buffer.byteLength(html), kind).toBeLessThanOrEqual(15_000);
    }
    const horaExtra = await render("hora-extra");
    expect(horaExtra).toContain("/pt-br/salary-to-hourly-calculator/jornada-42-horas");
  });
});
