// Spain's sueldo neto calculator on its lean page (src/lean/pages/salary-es-net.tsx), bundled by
// scripts/site-build/lean-build.ts. The sums are src/features/salaries/lib/es-net.ts; the note's sentences come from the form's data- attributes: data-e (no salary), data-r (the tipo and its base) and data-x (no withholding).
import { fmt } from "@/i18n/fmt";
import { esNet2026, exempt2026 } from "@/features/salaries/lib/es-net";
import { parseComma, runForm, written } from "./answer";

const EUR = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: "always",
});
const PERCENT = new Intl.NumberFormat("es-ES", { minimumFractionDigits: 2 });

const count = (text = "") => Math.max(0, Math.floor(Number(text) || 0));

const form = document.querySelector<HTMLFormElement>("form#sn");
if (form)
  runForm(
    form,
    ({ b = "", p, n, h, t, s }) => {
      const value = parseComma(b);
      if (value === null) return null;
      const { r = "", x = "" } = form.dataset;
      const children = count(h);
      const family = {
        children,
        underThree: Math.min(count(t), children),
        alone: s !== undefined,
      };
      const { irpf, gross, ss, net, month12, month14 } = esNet2026({
        gross: p === "m" ? value * (n === "12" ? 12 : 14) : value,
        ...family,
      });
      return {
        rows: written(EUR, { gross, ss, irpf: irpf.tax, net, month12, month14 }),
        note:
          irpf.tax > 0
            ? fmt(r, {
                rate: `${PERCENT.format(irpf.rate)}%`,
                ...written(EUR, { base: irpf.base, minimum: irpf.minimum }),
              })
            : fmt(x, { exempt: EUR.format(exempt2026(family)) }),
      };
    },
    parseComma,
  );
