// Mexico's sueldo neto calculator on its lean page (src/lean/pages/salary-mx-net.tsx), bundled by
// scripts/site-build/lean-build.ts. The sums are src/features/salaries/lib/mx-net.ts; the page prints the $15,000 example before the script
// runs, and the script rewrites each amount (dd[data-k]) and the note on every change. The note's sentences come
// from the form's data- attributes: data-e (no salary), data-m (minimum wage), data-b (the SBC) and data-s (the
// subsidio, when it applies).
import { fmt } from "@/i18n/fmt";
import { mxNet2026 } from "@/features/salaries/lib/mx-net";
import { parseAmount } from "@/features/salaries/lib/parse-amount";

const MXN = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: "always",
});

export function startMxNetCalculator(form: HTMLFormElement): void {
  const gross = form.elements.namedItem("b") as HTMLInputElement | null;
  const note = form.querySelector<HTMLElement>("output p");
  if (!gross || !note) return;
  const cells = new Map(
    [...form.querySelectorAll<HTMLElement>("dd[data-k]")].map((cell) => [cell.dataset.k, cell]),
  );
  const words = form.dataset;

  const render = () => {
    const value = parseAmount(gross.value, ".");
    if (value === null) {
      for (const cell of cells.values()) cell.textContent = "";
      note.textContent = words.e ?? "";
      return;
    }
    const pay = mxNet2026({ gross: value });
    const amounts: Record<string, number> = {
      gross: pay.gross,
      isr: pay.isr,
      subsidy: pay.subsidy,
      tax: pay.tax,
      imss: pay.imss.quota,
      net: pay.net,
    };
    for (const [key, cell] of cells) cell.textContent = MXN.format(amounts[key ?? ""] ?? 0);
    const lines = pay.minimum
      ? [words.m ?? ""]
      : [fmt(words.b ?? "", { sbc: MXN.format(pay.imss.sbc) })];
    if (!pay.minimum && pay.subsidy > 0)
      lines.push(fmt(words.s ?? "", { subsidy: MXN.format(pay.subsidy) }));
    note.textContent = lines.join(" ");
  };

  form.addEventListener("input", render);
  form.addEventListener("submit", (event) => event.preventDefault());
  render();
}

if (typeof document !== "undefined") {
  const form = document.querySelector<HTMLFormElement>("form#sm");
  if (form) startMxNetCalculator(form);
}
