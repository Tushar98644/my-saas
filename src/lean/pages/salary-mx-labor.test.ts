import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { MX_AGUINALDO_SLUG, MX_FINIQUITO_SLUG } from "@/features/salaries/lib/mx-labor-words";
import { resetEnvForTests } from "@/lib/env";
import { SEO_LIMITS } from "@/lib/seo/limits";
import { TEST_ASSETS } from "../assets";
import { isLeanPath } from "../paths";
import { headTags, ORIGIN, siteLinks, visibleText } from "../testing";
import {
  renderSalaryMxAguinaldo,
  renderSalaryMxFiniquito,
  SALARY_MX_AGUINALDO_PATH,
  SALARY_MX_FINIQUITO_PATH,
  salaryMxAguinaldoMeta,
  salaryMxFiniquitoMeta,
} from "./salary-mx-labor";
import { SALARY_MX_NET_PATH } from "./salary-mx-net";
import { payPageFile } from "./salary-parts";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

// Plain HTML with one small script: each page stays under 16 KB raw.
const BUDGET = 16_000;

describe("Mexico's finiquito calculator", () => {
  it("answers the search in its title and description, in Spanish alone", async () => {
    const html = await renderSalaryMxFiniquito(TEST_ASSETS);
    const tags = headTags(html);
    expect(tags).toContainEqual([
      "title",
      "Calculadora de finiquito 2026 (México): renuncia y despido",
    ]);
    expect(tags).toContainEqual(["canonical", `${ORIGIN}/es${SALARY_MX_FINIQUITO_PATH}`]);
    expect(tags.some(([name]) => name?.startsWith("alternate:"))).toBe(false);
    const { title, description } = salaryMxFiniquitoMeta();
    expect(title.length).toBeLessThanOrEqual(SEO_LIMITS.title);
    expect(description.length, description).toBeGreaterThanOrEqual(SEO_LIMITS.description.min);
    expect(description.length, description).toBeLessThanOrEqual(SEO_LIMITS.description.max);
    expect(description).toContain("$115,088 netos");
    expect(Buffer.byteLength(html)).toBeLessThan(BUDGET);
  });

  it("prints the example before the script runs, with the rules, vacation and ISR tables", async () => {
    const html = await renderSalaryMxFiniquito(TEST_ASSETS);
    const text = visibleText(html);
    expect(text).toContain(
      "Sueldo pendiente $7,500.00 Aguinaldo proporcional $4,027.40 Vacaciones $4,463.01 Prima vacacional $1,115.75 Prima de antigüedad $22,113.16 Indemnización de 3 meses $47,403.90 20 días por año $0.00 Total bruto $86,623.22",
    );
    expect(text).toContain("Si hubiera renunciado, su finiquito sería de $17,106.16 brutos");
    expect(text).toContain(
      "Prima de antigüedad: 12 días por año, salario tope de 2 salarios mínimos Solo con 15 años o más Sí, con cualquier antigüedad LFT art. 162",
    );
    expect(text).toContain("1 12 2 14 3 16 4 18 5 20 6 a 10 22 11 a 15 24");
    expect(text).toContain(
      "Indemnizaciones y prima de antigüedad (fr. XIII) 90 UMA por año de servicio $10,557.90 por año",
    );
    expect(html).toContain(`<script type=module src=${TEST_ASSETS.scripts.mxLabor}>`);
    expect(html).toContain("<form id=fq");
    expect(html).toContain("<input name=s type=date value=2023-01-16>");
  });

  it("links the aguinaldo and sueldo neto calculators, the hub and its sources", async () => {
    const html = await renderSalaryMxFiniquito(TEST_ASSETS);
    const page = new URL(`/es${SALARY_MX_FINIQUITO_PATH}`, ORIGIN);
    const paths = siteLinks(html, page).map((url) => url.pathname);
    for (const path of [
      "/es/salary-to-hourly-calculator",
      `/es${SALARY_MX_AGUINALDO_PATH}`,
      `/es${SALARY_MX_NET_PATH}`,
    ])
      expect(paths).toContain(path);
    expect(html).toContain("https://www.diputados.gob.mx/LeyesBiblio/pdf/LFT.pdf");
    expect(html).toContain("https://www.gob.mx/profedet");
    expect(isLeanPath(`/es${SALARY_MX_FINIQUITO_PATH}`)).toBe(true);
    expect(payPageFile("es", MX_FINIQUITO_SLUG)).toBe(
      "_l/p/es/salary/calculadora-finiquito-mexico.html",
    );
  });
});

describe("Mexico's aguinaldo calculator", () => {
  it("answers the search in its title and description, in Spanish alone", async () => {
    const html = await renderSalaryMxAguinaldo(TEST_ASSETS);
    const tags = headTags(html);
    expect(tags).toContainEqual([
      "title",
      "Calculadora de aguinaldo 2026 (México): proporcional e ISR",
    ]);
    expect(tags).toContainEqual(["canonical", `${ORIGIN}/es${SALARY_MX_AGUINALDO_PATH}`]);
    expect(tags.some(([name]) => name?.startsWith("alternate:"))).toBe(false);
    const { title, description } = salaryMxAguinaldoMeta();
    expect(title.length).toBeLessThanOrEqual(SEO_LIMITS.title);
    expect(description.length, description).toBeGreaterThanOrEqual(SEO_LIMITS.description.min);
    expect(description.length, description).toBeLessThanOrEqual(SEO_LIMITS.description.max);
    expect(description).toContain("Con $12,000 al mes son $5,730.10 netos.");
    expect(Buffer.byteLength(html)).toBeLessThan(BUDGET);
  });

  it("prints the $12,000 example, the ISR by art. 174 and art. 96, and the table", async () => {
    const html = await renderSalaryMxAguinaldo(TEST_ASSETS);
    const text = visibleText(html);
    expect(text).toContain(
      "Salario diario $400.00 Aguinaldo bruto $6,000.00 Parte exenta $3,519.30 Parte gravada $2,480.70 ISR retenido $269.90 Aguinaldo neto $5,730.10",
    );
    expect(text).toContain(
      "(art. 96), serían $366.29. Se paga antes del 20 de diciembre (art. 87).",
    );
    expect(text).toContain("la tasa 10.88% sobre $2,480.70 = $269.90");
    expect(text).toContain("$9,577.22 (salario mínimo) $4,788.61 $0.00 $4,788.61");
    expect(html).toContain("<form id=ag");
  });

  it("links the finiquito and sueldo neto calculators and the hub", async () => {
    const html = await renderSalaryMxAguinaldo(TEST_ASSETS);
    const page = new URL(`/es${SALARY_MX_AGUINALDO_PATH}`, ORIGIN);
    const paths = siteLinks(html, page).map((url) => url.pathname);
    expect(paths).toContain(`/es${SALARY_MX_FINIQUITO_PATH}`);
    expect(paths).toContain(`/es${SALARY_MX_NET_PATH}`);
    expect(paths).toContain("/es/salary-to-hourly-calculator");
    expect(isLeanPath(`/es${SALARY_MX_AGUINALDO_PATH}`)).toBe(true);
    expect(payPageFile("es", MX_AGUINALDO_SLUG)).toBe(
      "_l/p/es/salary/calculadora-aguinaldo-mexico.html",
    );
  });
});
