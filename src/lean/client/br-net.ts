// Brazil's salário líquido calculator on its lean page (src/lean/pages/salary-net.tsx), bundled by
// scripts/site-build/lean-build.ts. The sums are src/features/salaries/lib/br-net.ts; the page prints the R$ 3.000 example before the script
// runs, and the script rewrites each amount (dd[data-k]) and the note on every change. The note's sentences come
// from the form's data- attributes: data-e (no salary), data-s and data-l (which deduction the tax used), data-z
// and data-r (the 2026 reduction, when it zeroed or cut the tax).
import { fmt } from "@/i18n/fmt";
import { brNet2026 } from "@/features/salaries/lib/br-net";
import { parseAmount } from "@/features/salaries/lib/parse-amount";

const BRL = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: "always",
});

export function startNetCalculator(form: HTMLFormElement): void {
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | null;
  const gross = field("b");
  const dependents = field("d");
  const other = field("o");
  const note = form.querySelector<HTMLElement>("output p");
  if (!gross || !note) return;
  const cells = new Map(
    [...form.querySelectorAll<HTMLElement>("dd[data-k]")].map((cell) => [cell.dataset.k, cell]),
  );
  const words = form.dataset;

  const render = () => {
    const value = parseAmount(gross.value, ",");
    if (value === null) {
      for (const cell of cells.values()) cell.textContent = "";
      note.textContent = words.e ?? "";
      return;
    }
    const count = Math.max(0, Math.floor(Number(dependents?.value) || 0));
    const pay = brNet2026({
      gross: value,
      dependents: count,
      other: parseAmount(other?.value ?? "", ",") ?? 0,
    });
    const amounts: Record<string, number> = {
      gross: pay.gross,
      inss: pay.inss,
      irrf: pay.irrf.tax,
      other: pay.other,
      net: pay.net,
    };
    for (const [key, cell] of cells) cell.textContent = BRL.format(amounts[key ?? ""] ?? 0);
    const { irrf } = pay;
    const values = {
      deducted: BRL.format(irrf.deducted),
      base: BRL.format(irrf.base),
      table: BRL.format(irrf.table),
      reduction: BRL.format(irrf.reduction),
    };
    const lines = [fmt((irrf.deduction === "simplified" ? words.s : words.l) ?? "", values)];
    if (irrf.reduction > 0) lines.push(fmt((irrf.tax === 0 ? words.z : words.r) ?? "", values));
    note.textContent = lines.join(" ");
  };

  form.addEventListener("input", render);
  form.addEventListener("submit", (event) => event.preventDefault());
  render();
}

if (typeof document !== "undefined") {
  const form = document.querySelector<HTMLFormElement>("form#sl");
  if (form) startNetCalculator(form);
}
