// The five Brazilian labour calculators' forms (src/lean/pages/salary-br-labor.tsx) read the same way on the server,
// which prints each page's example, and in the browser (src/lean/client/br-labor.ts): a form's fields as text in,
// the result's rows and the sentence under them out. The sums are src/features/salaries/lib/br-labor.ts; only the notes' short
// templates live here, so the script carries no page copy.
import { fmt } from "@/i18n/fmt";
import {
  decimo2026,
  ferias2026,
  fgts2026,
  horaExtra2026,
  NIGHT_HOUR,
  parseDay,
  rescisao2026,
  SAQUE_ANIVERSARIO,
  type Exit,
  type Notice,
} from "./br-labor";
import type { IrrfResult } from "./br-net";
import { parseAmount } from "./parse-amount";

export const LABOR_KINDS = ["rescisao", "ferias", "hora-extra", "fgts", "decimo-terceiro"] as const;
export type LaborKind = (typeof LABOR_KINDS)[number];

// Each form's id on its page, which the script reads to know its calculator.
export const LABOR_FORM_ID: Record<LaborKind, string> = {
  rescisao: "rc",
  ferias: "fe",
  "hora-extra": "he",
  fgts: "fg",
  "decimo-terceiro": "dt",
};

// The result rows, in order, by calculator.
export const LABOR_ROWS = {
  rescisao: [
    "saldo",
    "aviso",
    "thirteenth",
    "ferias",
    "terco",
    "inss",
    "irrf",
    "discount",
    "net",
    "fine",
    "withdraw",
  ],
  ferias: ["ferias", "terco", "abono", "abonoTerco", "inss", "irrf", "net"],
  "hora-extra": ["hour", "at50", "at100", "night", "dsr", "total"],
  fgts: ["monthly", "deposits", "balance", "fine40", "fine20", "aniversario"],
  "decimo-terceiro": ["gross", "first", "inss", "irrf", "second", "net"],
} as const satisfies Record<LaborKind, readonly string[]>;

export const BRL = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: "always",
});
const brl = (value: number) => BRL.format(value);
const num = (value: number) =>
  new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(value);
const pct = (rate: number) => `${num(rate * 100)}%`;

// The sentences under each result. {placeholders} are filled from the result.
export const LABOR_NOTES = {
  exit: {
    s: "Dispensa sem justa causa: você saca o FGTS com a multa de 40% e pode pedir o seguro-desemprego.",
    p: "Pedido de demissão: não há multa do FGTS, saque do saldo nem seguro-desemprego.",
    j: "Justa causa: ficam só o saldo de salário e as férias vencidas com 1/3.",
    a: "Acordo (art. 484-A): metade do aviso indenizado, multa de 20% e saque de 80% do FGTS, sem seguro-desemprego.",
  },
  notice:
    "Aviso prévio de {days} dias ({years} anos completos), {paid} pagos sem trabalhar. 13º: {m13}/12; férias proporcionais: {mf}/12.",
  fgts: "Multa sobre {balance} de saldo do FGTS{estimated} mais {deposit} depositados na rescisão.",
  estimated: " (estimado: 8% do salário em cada mês, sem saques)",
  ferias:
    "INSS e IR só sobre as férias e o 1/3 ({taxed}); o abono e o seu 1/3 não pagam nenhum dos dois. A empresa paga até 2 dias antes das férias.",
  cut: "Quem vende 10 dias descansa no máximo 20: a conta usou {days} dias.",
  hour: "Valor da hora: {salary} ÷ {divisor} = {hour}. DSR: {extra} ÷ {workdays} dias úteis × {rest} domingos e feriados.",
  night: "{clock} horas noturnas de relógio contam como {counted} (hora de 52 min 30 s).",
  fgtsYield:
    "Saldo com juros de 3% ao ano, sem TR nem distribuição de lucros. Saque-aniversário: {rate} do saldo mais {extra}.",
  simplified: "O IR usou o desconto simplificado de {deducted}. Base de cálculo: {base}.",
  legal: "O IR usou as deduções legais (INSS e dependentes): {deducted}. Base de cálculo: {base}.",
  zeroed: "A redução da Lei 15.270/2025 zerou o imposto da tabela, de {table}.",
  reduced: "A redução da Lei 15.270/2025 tirou {reduction} do imposto da tabela, de {table}.",
} as const;

function irrfNote(irrf: IrrfResult): string[] {
  const n = LABOR_NOTES;
  const values = {
    deducted: brl(irrf.deducted),
    base: brl(irrf.base),
    table: brl(irrf.table),
    reduction: brl(irrf.reduction),
  };
  const lines = [fmt(irrf.deduction === "simplified" ? n.simplified : n.legal, values)];
  if (irrf.reduction > 0) lines.push(fmt(irrf.tax === 0 ? n.zeroed : n.reduced, values));
  return lines;
}

export type LaborResult = { rows: Record<string, number>; note: string };

const count = (text: string | undefined, fallback = 0) => {
  const value = Math.floor(Number(text));
  return Number.isFinite(value) && value >= 0 ? value : fallback;
};
const amount = (text: string | undefined) => parseAmount(text ?? "", ",");

// A result's rows by their keys, as numbers.
function rowsOf(kind: LaborKind, values: object): Record<string, number> {
  const all = values as Record<string, unknown>;
  return Object.fromEntries(LABOR_ROWS[kind].map((key) => [key, Number(all[key]) || 0]));
}

// One calculator's result from its fields as typed, or null while the salary (or a date) is missing.
export function laborResult(kind: LaborKind, field: Record<string, string>): LaborResult | null {
  const salary = amount(field.b);
  if (salary === null) return null;
  const dependents = count(field.d);
  const n = LABOR_NOTES;
  switch (kind) {
    case "rescisao": {
      const start = parseDay(field.a ?? "");
      const end = parseDay(field.e ?? "");
      if (!start || !end || end < start) return null;
      const exit = (["s", "p", "j", "a"].includes(field.t ?? "") ? field.t : "s") as Exit;
      const notice = (["i", "t", "n"].includes(field.v ?? "") ? field.v : "i") as Notice;
      const r = rescisao2026({
        salary,
        start,
        end,
        exit,
        notice,
        overdue: Math.min(2, count(field.f)),
        fgts: amount(field.g),
        dependents,
      });
      const lines: string[] = [n.exit[exit]];
      if (exit !== "j")
        lines.push(
          fmt(n.notice, {
            days: r.noticeDays,
            years: r.years,
            paid: r.paidNoticeDays,
            m13: r.thirteenthMonths,
            mf: r.vacationMonths,
          }),
        );
      if (r.fine > 0)
        lines.push(
          fmt(n.fgts, {
            balance: brl(r.fgtsBalance),
            estimated: r.fgtsEstimated ? n.estimated : "",
            deposit: brl(r.fgtsDeposit),
          }),
        );
      return { rows: rowsOf(kind, r), note: lines.join(" ") };
    }
    case "ferias": {
      const asked = count(field.n, 30);
      const sell = field.v === "1";
      const f = ferias2026({
        salary,
        average: amount(field.m) ?? 0,
        days: asked,
        sell,
        dependents,
      });
      const lines = [fmt(n.ferias, { taxed: brl(f.ferias + f.terco) })];
      if (f.days !== asked) lines.push(fmt(n.cut, { days: f.days }));
      lines.push(...irrfNote(f.irrf));
      return { rows: rowsOf(kind, { ...f, irrf: f.irrf.tax }), note: lines.join(" ") };
    }
    case "hora-extra": {
      const divisor = count(field.q, 220) || 220;
      const h = horaExtra2026({
        salary,
        divisor,
        at50: amount(field.h) ?? 0,
        at100: amount(field.x) ?? 0,
        night: amount(field.n) ?? 0,
        workdays: count(field.u),
        restDays: count(field.r),
      });
      const lines = [
        fmt(n.hour, {
          salary: brl(salary),
          divisor,
          hour: brl(h.hour),
          extra: brl(h.at50 + h.at100 + h.night),
          workdays: count(field.u),
          rest: count(field.r),
        }),
      ];
      const clock = amount(field.n) ?? 0;
      if (clock > 0)
        lines.push(fmt(n.night, { clock: num(clock), counted: num(clock * NIGHT_HOUR) }));
      return { rows: rowsOf(kind, h), note: lines.join(" ") };
    }
    case "fgts": {
      const g = fgts2026({ salary, months: count(field.n), apprentice: field.t === "a" });
      const band = SAQUE_ANIVERSARIO.find((row) => g.balance <= row.upTo) ?? SAQUE_ANIVERSARIO[6];
      return {
        rows: rowsOf(kind, g),
        note: fmt(n.fgtsYield, { rate: pct(band.rate), extra: brl(band.extra) }),
      };
    }
    case "decimo-terceiro": {
      const d = decimo2026({ salary, months: count(field.n, 12), dependents });
      return { rows: rowsOf(kind, { ...d, irrf: d.irrf.tax }), note: irrfNote(d.irrf).join(" ") };
    }
  }
}
