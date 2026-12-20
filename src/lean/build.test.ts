import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { monthlyAmountsFor, PAY_AMOUNTS } from "@/lib/pay/amounts";
import { TEST_ASSETS } from "./assets";
import { writeSalaryHubs, writeSalaryPages } from "./build";
import { hintTarget } from "./client/a";

// Every company and amount has its page here (kept.test.ts checks the real list).
vi.mock("@/lib/seo-pages/kept", () => import("@/lib/seo-pages/kept-all"));
vi.mock("@/lib/pay/kept-amounts", () => ({ keptAmount: () => true }));

const dirs: string[] = [];
afterAll(async () => {
  for (const dir of dirs) await rm(dir, { recursive: true, force: true });
});

describe("the lean build", () => {
  it("writes a page only where the language publishes the calculator, so the rest are 404s", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "lean-"));
    dirs.push(dir);
    // As if German hadn't translated the calculator yet.
    const pages = await writeSalaryPages(dir, TEST_ASSETS, async (locale) => locale !== "de");
    // Every hour and year in four languages, Brazil's and France's months, Brazil's 42-hour week guide and net pay
    // calculator and its five labour calculators, and Spain's and Mexico's net pay calculators and Mexico's finiquito and
    // aguinaldo in Spanish.
    const months = monthlyAmountsFor("pt-BR").length + monthlyAmountsFor("fr").length;
    expect(pages).toHaveLength(PAY_AMOUNTS.length * 4 + months + 11);
    expect(existsSync(path.join(dir, "_l/p/en/salary/48000-a-year.html"))).toBe(true);
    expect(existsSync(path.join(dir, "_l/p/pt-br/salary/25-an-hour.html"))).toBe(true);
    expect(existsSync(path.join(dir, "_l/p/pt-br/salary/1621-a-month.html"))).toBe(true);
    expect(existsSync(path.join(dir, "_l/p/pt-br/salary/jornada-42-horas.html"))).toBe(true);
    // Brazil's five labour calculators (src/lean/pages/salary-br-labor.tsx).
    expect(existsSync(path.join(dir, "_l/p/pt-br/salary/calculadora-rescisao.html"))).toBe(true);
    expect(existsSync(path.join(dir, "_l/p/pt-br/salary/calculadora-decimo-terceiro.html"))).toBe(
      true,
    );
    expect(existsSync(path.join(dir, "_l/p/pt-br/salary/calculadora-salario-liquido.html"))).toBe(
      true,
    );
    expect(existsSync(path.join(dir, "_l/p/es/salary/calculadora-sueldo-neto.html"))).toBe(true);
    expect(existsSync(path.join(dir, "_l/p/es/salary/calculadora-sueldo-neto-mexico.html"))).toBe(
      true,
    );
    for (const slug of ["calculadora-finiquito-mexico", "calculadora-aguinaldo-mexico"])
      expect(existsSync(path.join(dir, `_l/p/es/salary/${slug}.html`)), slug).toBe(true);
    expect(existsSync(path.join(dir, "_l/p/en/salary/3000-a-month.html"))).toBe(false);
    expect(existsSync(path.join(dir, "_l/p/es/salary/3000-a-month.html"))).toBe(false);
    expect(existsSync(path.join(dir, "_l/p/de/salary/48000-a-year.html"))).toBe(false);
    expect(existsSync(path.join(dir, "_l/p/de/salary/3000-a-month.html"))).toBe(false);
    expect(existsSync(path.join(dir, "_l/p/en/salary/48001-a-year.html"))).toBe(false);
  });

  it("writes the salary hub beside its amounts, and none for a language that doesn't publish it", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "lean-"));
    dirs.push(dir);
    const pages = await writeSalaryHubs(dir, TEST_ASSETS, async (locale) => locale !== "fr");
    expect(pages.map((page) => page.file)).toEqual([
      "_l/p/en/salary.html",
      "_l/p/es/salary.html",
      "_l/p/pt-br/salary.html",
      "_l/p/de/salary.html",
    ]);
    expect(existsSync(path.join(dir, "_l/p/pt-br/salary.html"))).toBe(true);
    expect(existsSync(path.join(dir, "_l/p/fr/salary.html"))).toBe(false);
  });
});

describe("the language hint", () => {
  const available = new Map([
    ["en", "/salary-to-hourly-calculator/25-an-hour"],
    ["es", "/es/salary-to-hourly-calculator/25-an-hour"],
  ]);

  it("offers the browser's first language the page is in, and nothing to an English reader", () => {
    expect(hintTarget(["es-MX", "en"], available)).toEqual({
      locale: "es",
      href: "/es/salary-to-hourly-calculator/25-an-hour",
    });
    expect(hintTarget(["en-GB", "es"], available)).toBeNull();
    expect(hintTarget(["de-DE"], available)).toBeNull();
  });
});
