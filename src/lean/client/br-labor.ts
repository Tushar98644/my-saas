// Brazil's five labour calculators (rescisão, férias, hora extra, FGTS and 13º) on their lean pages
// (src/lean/pages/salary-br-labor.tsx), bundled by scripts/site-build/lean-build.ts. Each page has one form whose id names its
// calculator (src/features/salaries/lib/br-labor-form.ts LABOR_FORM_ID); the page prints its example before the script runs, and
// the script rewrites each amount (dd[data-k]) and the note on every change, or the form's data-e while the salary
// or a date is missing.
import {
  BRL,
  LABOR_FORM_ID,
  LABOR_KINDS,
  laborResult,
  type LaborKind,
} from "@/features/salaries/lib/br-labor-form";

export function startLaborCalculator(form: HTMLFormElement, kind: LaborKind): void {
  const note = form.querySelector<HTMLElement>("output p");
  if (!note) return;
  const cells = [...form.querySelectorAll<HTMLElement>("dd[data-k]")];

  const render = () => {
    const fields: Record<string, string> = {};
    for (const element of form.elements) {
      const input = element as HTMLInputElement;
      if (input.name) fields[input.name] = input.value;
    }
    const result = laborResult(kind, fields);
    for (const cell of cells)
      cell.textContent = result ? BRL.format(result.rows[cell.dataset.k ?? ""] ?? 0) : "";
    note.textContent = result ? result.note : (form.dataset.e ?? "");
  };

  form.addEventListener("input", render);
  form.addEventListener("submit", (event) => event.preventDefault());
  render();
}

if (typeof document !== "undefined") {
  for (const kind of LABOR_KINDS) {
    const form = document.querySelector<HTMLFormElement>(`form#${LABOR_FORM_ID[kind]}`);
    if (form) startLaborCalculator(form, kind);
  }
}
