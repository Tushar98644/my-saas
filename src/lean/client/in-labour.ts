// India's gratuity, salary hike and leave encashment calculators on their lean pages
// (src/lean/pages/salary-in-labour.tsx), bundled by src/lean/build.ts into public/_l/a/in-labour.<hash>.js.
// Each page has one form whose id names its calculator (src/features/salaries/lib/in-labour.ts IN_LABOUR_FORM_ID); the page
// prints its example before the script runs, and the script rewrites each row (dd[data-k]) and the note on every
// change, or shows the form's data-e while an amount is missing.
import {
  IN_LABOUR_FORM_ID,
  IN_LABOUR_KINDS,
  inLabourResult,
  type InLabourKind,
} from "@/features/salaries/lib/in-labour";

export function startInLabour(form: HTMLFormElement, kind: InLabourKind): void {
  const note = form.querySelector<HTMLElement>("output p");
  if (!note) return;
  const cells = [...form.querySelectorAll<HTMLElement>("dd[data-k]")];

  const render = () => {
    const fields: Record<string, string> = {};
    for (const element of form.elements) {
      const input = element as HTMLInputElement;
      if (input.name) fields[input.name] = input.value;
    }
    const result = inLabourResult(kind, fields);
    for (const cell of cells) cell.textContent = result?.rows[cell.dataset.k ?? ""] ?? "";
    note.textContent = result ? result.note : (form.dataset.e ?? "");
  };

  form.addEventListener("input", render);
  form.addEventListener("change", render);
  form.addEventListener("submit", (event) => event.preventDefault());
  render();
}

if (typeof document !== "undefined") {
  for (const kind of IN_LABOUR_KINDS) {
    const form = document.querySelector<HTMLFormElement>(`form#${IN_LABOUR_FORM_ID[kind]}`);
    if (form) startInLabour(form, kind);
  }
}
