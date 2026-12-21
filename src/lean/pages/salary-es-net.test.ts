import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ES_NET_SLUG } from "@/features/salaries/lib/es-net-words";
import { MX_NET_SLUG } from "@/features/salaries/lib/mx-net-words";
import { resetEnvForTests } from "@/lib/env";
import { SEO_LIMITS } from "@/lib/seo/limits";
import { TEST_ASSETS } from "../assets";
import { isLeanPath } from "../paths";
import { headTags, ORIGIN, siteLinks, visibleText } from "../testing";
import { renderSalaryEsNet, SALARY_ES_NET_PATH, salaryEsNetMeta } from "./salary-es-net";
import { renderSalaryMxNet, SALARY_MX_NET_PATH, salaryMxNetMeta } from "./salary-mx-net";
import { payPageFile } from "./salary-parts";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

const NBSP = " ";

describe("Spain's sueldo neto calculator", () => {
  it("has a Spanish title and description with the year, in Spanish alone", async () => {
    const html = await renderSalaryEsNet(TEST_ASSETS);
    const tags = headTags(html);
    expect(tags).toContainEqual(["title", "Calculadora de sueldo neto 2026 (España): IRPF y SS"]);
    expect(tags).toContainEqual(["canonical", `${ORIGIN}/es${SALARY_ES_NET_PATH}`]);
    expect(tags.some(([name]) => name?.startsWith("alternate:"))).toBe(false);
    expect(html).toMatch(/<html lang=es>/);
    const { title, description } = salaryEsNetMeta();
    expect(title.length).toBeLessThanOrEqual(SEO_LIMITS.title);
    expect(description.length, description).toBeGreaterThanOrEqual(SEO_LIMITS.description.min);
    expect(description.length, description).toBeLessThanOrEqual(SEO_LIMITS.description.max);
    expect(description).toContain(`30.000${NBSP}€ brutos al año son 23.124${NBSP}€ netos`);
  });

  it("prints the 30.000 € example before the script runs, and the 2026 tables", async () => {
    const html = await renderSalaryEsNet(TEST_ASSETS);
    const text = visibleText(html);
    const eur = (amount: string) => `${amount}${NBSP}€`;
    expect(text).toContain(
      `Sueldo bruto anual ${eur("30.000,00")} Seguridad Social ${eur("1.950,00")} Retención de IRPF ${eur("4.926,00")} Sueldo neto anual ${eur("23.124,00")} Neto al mes (12 pagas) ${eur("1.927,00")} Neto al mes (14 pagas) ${eur("1.651,71")}`,
    );
    expect(text).toContain(`Tipo de retención: 16,42%. Base de retención: ${eur("26.050,00")}`);
    // The table: the SMI, capped at 43% of the pay above 15.876 €.
    expect(text).toContain(`${eur("17.094")} (SMI) ${eur("1.111,08")} ${eur("523,08")}`);
    expect(text).toContain(`de ${eur("60.000")} a ${eur("300.000")} 45%`);
    expect(text).toContain("Mecanismo de Equidad Intergeneracional (MEI) 0,15%");
    expect(text).toContain("Total 6,5%");
    expect(text).toContain(`La base máxima es ${eur("5.101,20")} al mes`);
    expect(html).toContain(`<script type=module src=${TEST_ASSETS.scripts.esNet}>`);
    expect(html).toContain("<form id=sn");
  });

  it("links the yearly pages, the hub, Mexico's calculator and its sources", async () => {
    const html = await renderSalaryEsNet(TEST_ASSETS);
    const page = new URL(`/es${SALARY_ES_NET_PATH}`, ORIGIN);
    const paths = siteLinks(html, page).map((url) => url.pathname);
    for (const path of [
      "/es/salary-to-hourly-calculator",
      "/es/salary-to-hourly-calculator/20000-a-year",
      "/es/salary-to-hourly-calculator/100000-a-year",
      `/es${SALARY_MX_NET_PATH}`,
    ])
      expect(paths).toContain(path);
    expect(html).toContain("https://www.boe.es/buscar/act.php?id=BOE-A-2026-7296");
    expect(isLeanPath(`/es${SALARY_ES_NET_PATH}`)).toBe(true);
    expect(payPageFile("es", ES_NET_SLUG)).toBe("_l/p/es/salary/calculadora-sueldo-neto.html");
  });
});

describe("Mexico's sueldo neto calculator", () => {
  it("has a Spanish title and description in pesos, in Spanish alone", async () => {
    const html = await renderSalaryMxNet(TEST_ASSETS);
    const tags = headTags(html);
    expect(tags).toContainEqual(["title", "Calculadora de sueldo neto 2026 (México): ISR e IMSS"]);
    expect(tags).toContainEqual(["canonical", `${ORIGIN}/es${SALARY_MX_NET_PATH}`]);
    expect(tags.some(([name]) => name?.startsWith("alternate:"))).toBe(false);
    const { title, description } = salaryMxNetMeta();
    expect(title.length).toBeLessThanOrEqual(SEO_LIMITS.title);
    expect(description.length, description).toBeGreaterThanOrEqual(SEO_LIMITS.description.min);
    expect(description.length, description).toBeLessThanOrEqual(SEO_LIMITS.description.max);
    expect(description).toContain("Un sueldo de $10,000 deja $9,557.42 netos.");
  });

  it("prints the $10,000 example before the script runs, and the 2026 tariff", async () => {
    const html = await renderSalaryMxNet(TEST_ASSETS);
    const text = visibleText(html);
    expect(text).toContain(
      "Sueldo bruto $10,000.00 ISR según tarifa $729.02 Subsidio para el empleo $535.65 ISR retenido $193.37 Cuotas del IMSS $249.21 Sueldo neto $9,557.42",
    );
    expect(text).toContain("$9,577.22 (salario mínimo) $0.00 $0.00 $9,577.22");
    expect(text).toContain("$425,642.00 en adelante $133,488.54 35%");
    expect(text).toContain("$7,168.52 $12,598.02 $420.95 10.88%");
    expect(text).toContain("Cesantía en edad avanzada y vejez 1.125%");
    expect(html).toContain(`<script type=module src=${TEST_ASSETS.scripts.mxNet}>`);
    expect(html).toContain("<form id=sm");
  });

  it("links the hub, Spain's calculator and its sources", async () => {
    const html = await renderSalaryMxNet(TEST_ASSETS);
    const page = new URL(`/es${SALARY_MX_NET_PATH}`, ORIGIN);
    const paths = siteLinks(html, page).map((url) => url.pathname);
    expect(paths).toContain("/es/salary-to-hourly-calculator");
    expect(paths).toContain(`/es${SALARY_ES_NET_PATH}`);
    expect(html).toContain(
      "https://dof.gob.mx/nota_detalle.php?codigo=5777649&amp;fecha=31/12/2025",
    );
    expect(isLeanPath(`/es${SALARY_MX_NET_PATH}`)).toBe(true);
    expect(payPageFile("es", MX_NET_SLUG)).toBe(
      "_l/p/es/salary/calculadora-sueldo-neto-mexico.html",
    );
  });
});
