import { describe, expect, it } from "vitest";
import {
  calendarMonths,
  decimo2026,
  ferias2026,
  fgts2026,
  horaExtra2026,
  monthsFrom,
  noticeDays,
  parseDay,
  rescisao2026,
  saqueAniversario,
  serviceYears,
} from "./br-labor";
import { laborResult } from "./br-labor-form";
import { inss2026, irrf2026 } from "./br-net";

const day = (text: string) => parseDay(text)!;

describe("dates", () => {
  it("counts full years, months with 15 days and the 13º's calendar months", () => {
    expect(serviceYears(day("2024-03-01"), day("2026-02-28"))).toBe(2);
    expect(serviceYears(day("2024-03-01"), day("2026-02-27"))).toBe(1);
    expect(serviceYears(day("2024-03-01"), day("2026-03-01"))).toBe(2);
    expect(monthsFrom(day("2026-03-01"), day("2026-08-14"))).toBe(5);
    expect(monthsFrom(day("2026-03-01"), day("2026-08-15"))).toBe(6);
    // Admitted on 10 March: March to December, 10/12 (Lei 4.090/1962, 15 days make a month).
    expect(calendarMonths(day("2026-03-10"), day("2026-12-31"))).toBe(10);
    expect(calendarMonths(day("2026-03-18"), day("2026-12-31"))).toBe(9);
    expect(parseDay("2026-13-01")).toBeNull();
    expect(parseDay("2026-04-31")).toBeNull();
    expect(parseDay("15/07/2026")).toBeNull();
  });

  it("gives 30 days of notice plus 3 a full year, up to 90 (Lei 12.506/2011)", () => {
    expect(noticeDays(0)).toBe(30);
    expect(noticeDays(1)).toBe(33);
    expect(noticeDays(2)).toBe(36);
    expect(noticeDays(20)).toBe(90);
    expect(noticeDays(35)).toBe(90);
  });
});

describe("rescisão", () => {
  const base = { salary: 3_000, start: day("2024-03-01"), end: day("2026-07-15") };

  it("pays a dismissal without cause in full, taxing only the saldo and the 13º", () => {
    const r = rescisao2026({ ...base, exit: "s", notice: "i" });
    expect(r).toMatchObject({
      years: 2,
      noticeDays: 36,
      paidNoticeDays: 36,
      balanceDays: 15,
      thirteenthMonths: 8,
      vacationMonths: 6,
      saldo: 1_500,
      aviso: 3_600,
      thirteenth: 2_000,
      ferias: 1_500,
      terco: 500,
      discount: 0,
      // INSS: 7,5% of R$ 1.500 on the saldo, R$ 155,69 on the 13º apart; no income tax on either.
      inss: 268.19,
      irrf: 0,
      gross: 9_100,
      net: 8_831.81,
    });
    expect(r.projectedEnd.toISOString().slice(0, 10)).toBe("2026-08-20");
    expect(r.fgtsEstimated).toBe(true);
    // 8% on the saldo, the notice and the 13º joins the balance before the 40% fine.
    expect(r.fgtsDeposit).toBe(568);
    expect(r.fine).toBe(Math.round((r.fgtsBalance + 568) * 40) / 100);
  });

  it("halves the notice and the fine in an acordo, and lets 80% of the FGTS out", () => {
    const r = rescisao2026({ ...base, exit: "a", notice: "i", fgts: 10_000 });
    expect(r.paidNoticeDays).toBe(18);
    expect(r.aviso).toBe(1_800);
    expect(r.fgtsBalance).toBe(10_000);
    const fgts = 10_000 + r.fgtsDeposit;
    expect(r.fine).toBeCloseTo(fgts * 0.2, 2);
    expect(r.withdraw).toBeCloseTo(fgts * 0.8 + r.fine, 2);
  });

  it("keeps a month's pay when the employee resigns without notice, and pays no fine", () => {
    const r = rescisao2026({ ...base, exit: "p", notice: "n" });
    expect(r.aviso).toBe(0);
    expect(r.discount).toBe(3_000);
    expect(r.thirteenthMonths).toBe(7);
    expect(r.fine).toBe(0);
    expect(r.withdraw).toBe(0);
  });

  it("pays only the saldo and overdue férias with 1/3 after a justa causa", () => {
    const r = rescisao2026({ ...base, exit: "j", notice: "i", overdue: 1 });
    expect(r).toMatchObject({ aviso: 0, thirteenth: 0, ferias: 3_000, terco: 1_000, fine: 0 });
    expect(r.gross).toBe(1_500 + 4_000);
  });

  it("counts a whole month as 30 days, February too", () => {
    const r = rescisao2026({ ...base, end: day("2026-02-28"), exit: "s", notice: "t" });
    expect(r.balanceDays).toBe(30);
    expect(r.saldo).toBe(3_000);
  });
});

describe("férias", () => {
  it("taxes the férias and the 1/3, never the abono", () => {
    const f = ferias2026({ salary: 3_000, days: 30, sell: false });
    expect(f).toMatchObject({ ferias: 3_000, terco: 1_000, abono: 0, inss: 368.6, net: 3_631.4 });
    // The table's R$ 114,76 is zeroed by Lei 15.270/2025: R$ 4.000 is under R$ 5.000.
    expect(f.irrf).toMatchObject({ table: 114.76, tax: 0 });
    const sold = ferias2026({ salary: 3_000, days: 30, sell: true });
    expect(sold).toMatchObject({ days: 20, ferias: 2_000, abono: 1_000, abonoTerco: 333.33 });
    expect(sold.inss).toBe(inss2026(2_666.67));
    expect(sold.net).toBe(3_784.31);
  });
});

describe("hora extra", () => {
  it("pays 50% and 100% on the divisor's hour, the night premium and the DSR", () => {
    const at220 = horaExtra2026({
      salary: 3_000,
      divisor: 220,
      at50: 10,
      at100: 0,
      night: 0,
      workdays: 26,
      restDays: 4,
    });
    expect(at220).toMatchObject({ hour: 13.64, at50: 204.55, dsr: 31.47, total: 236.02 });
    const at210 = horaExtra2026({
      salary: 3_000,
      divisor: 210,
      at50: 10,
      at100: 2,
      night: 7,
      workdays: 26,
      restDays: 4,
    });
    // 7 clock hours from 22h to 5h pay as 8, each at 20% more.
    expect(at210).toMatchObject({ hour: 14.29, at50: 214.29, at100: 57.14, night: 22.86 });
    expect(at210.nightHours).toBeCloseTo(8, 10);
  });
});

describe("FGTS", () => {
  it("deposits 8% a month and grows at 3% a year", () => {
    const g = fgts2026({ salary: 3_000, months: 12 });
    expect(g).toMatchObject({ monthly: 240, deposits: 3_200, balance: 3_243.77 });
    expect(g.fine40).toBe(1_297.51);
    expect(fgts2026({ salary: 3_000, months: 12, apprentice: true }).monthly).toBe(60);
  });

  it("follows the saque-aniversário annex of Lei 8.036/1990", () => {
    expect(saqueAniversario(500)).toBe(250);
    expect(saqueAniversario(800)).toBe(370);
    expect(saqueAniversario(1_500)).toBe(600);
    expect(saqueAniversario(8_000)).toBe(2_250);
    expect(saqueAniversario(12_000)).toBe(2_950);
    expect(saqueAniversario(18_000)).toBe(3_700);
    expect(saqueAniversario(25_000)).toBe(4_150);
  });
});

describe("13º salário", () => {
  it("splits the 13º and taxes it apart, with the 2026 reduction", () => {
    expect(decimo2026({ salary: 3_000, months: 12 })).toMatchObject({
      gross: 3_000,
      first: 1_500,
      inss: 248.6,
      second: 1_251.4,
      net: 2_751.4,
    });
    const high = decimo2026({ salary: 6_000, months: 12 });
    expect(high.inss).toBe(641.51);
    expect(high.irrf).toMatchObject({ table: 564.85, reduction: 179.75, tax: 385.1 });
    expect(high.second).toBe(1_973.39);
    expect(decimo2026({ salary: 3_000, months: 10 }).gross).toBe(2_500);
  });

  it("reproduces the Receita's R$ 6.000 example with the simplified discount", () => {
    // gov.br/receitafederal, 2025-12: base R$ 5.392,80, table R$ 574,29, reduction R$ 179,75, tax R$ 394,54.
    expect(irrf2026(6_000, 0)).toMatchObject({
      base: 5_392.8,
      table: 574.29,
      reduction: 179.75,
      tax: 394.54,
    });
  });
});

describe("the forms", () => {
  it("read typed fields and wait for a salary and dates", () => {
    expect(laborResult("fgts", { b: "" })).toBeNull();
    expect(laborResult("rescisao", { b: "3.000", a: "2026-05-01", e: "2026-01-01" })).toBeNull();
    const result = laborResult("hora-extra", {
      b: "3.000",
      q: "210",
      h: "10",
      x: "0",
      n: "7",
      u: "26",
      r: "4",
    });
    expect(result?.rows.at50).toBe(214.29);
    expect(result?.note).toContain("7 horas noturnas de relógio contam como 8");
    const ferias = laborResult("ferias", { b: "3.000", n: "30", v: "1" });
    expect(ferias?.rows.abono).toBe(1_000);
    expect(ferias?.note).toContain("a conta usou 20 dias");
  });
});
