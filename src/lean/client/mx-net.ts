// Mexico's sueldo neto calculator on its lean page (src/lean/pages/salary-mx-net.tsx), bundled by
// scripts/site-build/lean-build.ts. The sums are src/features/salaries/lib/mx-net.ts; the note's sentences come from the form's data- attributes: data-e (no salary), data-m (minimum wage), data-b (the SBC) and data-s (the
// subsidio, when it applies).
import { fmt } from "@/i18n/fmt";
import { mxNet2026 } from "@/features/salaries/lib/mx-net";
import { parseAmount } from "@/features/salaries/lib/parse-amount";
import { runForm, written } from "./answer";

const MXN = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: "always",
});

const form = document.querySelector<HTMLFormElement>("form#sm");
if (form)
  runForm(form, ({ b = "" }) => {
    const value = parseAmount(b, ".");
    if (value === null) return null;
    const { m = "", b: sbc = "", s = "" } = form.dataset;
    const { gross, isr, subsidy, tax, imss, net, minimum } = mxNet2026({ gross: value });
    const lines = minimum ? [m] : [fmt(sbc, { sbc: MXN.format(imss.sbc) })];
    if (!minimum && subsidy > 0) lines.push(fmt(s, { subsidy: MXN.format(subsidy) }));
    return {
      rows: written(MXN, { gross, isr, subsidy, tax, imss: imss.quota, net }),
      note: lines.join(" "),
    };
  });
