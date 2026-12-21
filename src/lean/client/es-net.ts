// Spain's sueldo neto calculator on its lean page (src/lean/pages/salary-es-net.tsx), bundled by
// scripts/site-build/lean-build.ts. The sums are src/features/salaries/lib/es-net.ts; the page prints the 30.000 € example before the script
// runs, and the script rewrites each amount (dd[data-k]) and the note on every change. The note's sentences come
// from the form's data- attributes: data-e (no salary), data-r (the tipo and its base) and data-x (no withholding).
import { fmt } from "@/i18n/fmt";
import { esNet2026, exempt2026 } from "@/features/salaries/lib/es-net";
import { parseAmount } from "@/features/salaries/lib/parse-amount";

const EUR = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: "always",
});
const PERCENT = new Intl.NumberFormat("es-ES", { minimumFractionDigits: 2 });

export function startEsNetCalculator(form: HTMLFormElement): void {
  const field = (name: string) =>
    form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | null;
  const gross = field("b");
  const note = form.querySelector<HTMLElement>("output p");
  if (!gross || !note) return;
  const cells = new Map(
    [...form.querySelectorAll<HTMLElement>("dd[data-k]")].map((cell) => [cell.dataset.k, cell]),
  );
  const words = form.dataset;
  const count = (name: string) => Math.max(0, Math.floor(Number(field(name)?.value) || 0));

  const render = () => {
    const value = parseAmount(gross.value, ",");
    if (value === null) {
      for (const cell of cells.values()) cell.textContent = "";
      note.textContent = words.e ?? "";
      return;
    }
    const monthly = field("p")?.value === "m";
    const pagas = field("n")?.value === "12" ? 12 : 14;
    const children = count("h");
    const family = {
      children,
      underThree: Math.min(count("t"), children),
      alone: (field("s") as HTMLInputElement | null)?.checked ?? false,
    };
    const pay = esNet2026({ gross: monthly ? value * pagas : value, ...family });
    const amounts: Record<string, number> = {
      gross: pay.gross,
      ss: pay.ss,
      irpf: pay.irpf.tax,
      net: pay.net,
      month12: pay.month12,
      month14: pay.month14,
    };
    for (const [key, cell] of cells) cell.textContent = EUR.format(amounts[key ?? ""] ?? 0);
    note.textContent =
      pay.irpf.tax > 0
        ? fmt(words.r ?? "", {
            rate: `${PERCENT.format(pay.irpf.rate)}%`,
            base: EUR.format(pay.irpf.base),
            minimum: EUR.format(pay.irpf.minimum),
          })
        : fmt(words.x ?? "", { exempt: EUR.format(exempt2026(family)) });
  };

  form.addEventListener("input", render);
  form.addEventListener("change", render);
  form.addEventListener("submit", (event) => event.preventDefault());
  render();
}

if (typeof document !== "undefined") {
  const form = document.querySelector<HTMLFormElement>("form#sn");
  if (form) startEsNetCalculator(form);
}
