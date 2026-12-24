// data-e no salary, data-s/-l the deduction used, data-z/-r the reduction zeroed or cut the tax.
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
