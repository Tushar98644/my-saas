// Brazil's salário líquido calculator on its lean page (src/lean/pages/salary-net.tsx), bundled by
// scripts/site-build/lean-build.ts. The sums are src/features/salaries/lib/br-net.ts; the note's sentences come from the form's data- attributes: data-e (no salary), data-s and data-l (which deduction the tax used), data-z
// and data-r (the 2026 reduction, when it zeroed or cut the tax).
import { fmt } from "@/i18n/fmt";
import { brNet2026 } from "@/features/salaries/lib/br-net";
import { parseComma, runForm, written } from "./answer";

const BRL = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: "always",
});

const form = document.querySelector<HTMLFormElement>("form#sl");
if (form)
  runForm(
    form,
    ({ b = "", d, o = "" }) => {
      const gross = parseComma(b);
      if (gross === null) return null;
      const { s = "", l = "", z = "", r = "" } = form.dataset;
      const pay = brNet2026({
        gross,
        dependents: Math.max(0, Math.floor(Number(d) || 0)),
        other: parseComma(o) ?? 0,
      });
      const { irrf } = pay;
      const values = written(BRL, {
        deducted: irrf.deducted,
        base: irrf.base,
        table: irrf.table,
        reduction: irrf.reduction,
      });
      const lines = [fmt(irrf.deduction === "simplified" ? s : l, values)];
      if (irrf.reduction > 0) lines.push(fmt(irrf.tax === 0 ? z : r, values));
      return {
        rows: written(BRL, {
          gross: pay.gross,
          inss: pay.inss,
          irrf: irrf.tax,
          other: pay.other,
          net: pay.net,
        }),
        note: lines.join(" "),
      };
    },
    parseComma,
  );
