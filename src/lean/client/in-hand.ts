// The in-hand salary calculator on India's pages (src/lean/pages/salary-lpa.tsx), bundled by src/lean/in-hand-build.ts
// into public/_l/a/in-hand.<hash>.js. The sums are src/lib/pay/in-tax.ts; the words come from the form's data-
// attributes: the row labels (data-l, joined by |), the empty and invalid sentences (data-e, data-x) and the note
// (data-n). A CTC up to 100 is read as lakhs (12 → ₹12,00,000), so "12", "12 lpa" and "12,00,000" all work.
import { IN_MAX_CTC, inHand, LAKH, rupees, type PfBasis } from "@/lib/pay/in-tax";

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text?: string,
  className?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

// "12", "12.5 LPA", "12 lakh", "₹12,00,000" → rupees a year; null when empty or not a number.
export function parseCtc(text: string): number | null {
  const plain = text.toLowerCase().replace(/[₹,\s]|rs\.?|inr|lpa|lakhs?|lacs?/g, "");
  if (!plain || !/^\d+(?:\.\d+)?$/.test(plain)) return null;
  const value = Number(plain);
  return value <= 100 ? value * LAKH : value;
}

export function startInHand(form: HTMLFormElement): void {
  const output = form.querySelector("output");
  const field = (name: string) =>
    form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | null;
  const ctc = field("a") as HTMLInputElement | null;
  const pf = field("p") as HTMLSelectElement | null;
  const tax = field("t") as HTMLInputElement | null;
  if (!output || !ctc || !pf || !tax) return;
  ctc.inputMode = "decimal";
  ctc.autocomplete = "off";
  tax.type = "number";
  tax.inputMode = "numeric";
  tax.min = "0";
  tax.max = "2500";
  const labels = (form.dataset.l ?? "").split("|");

  const render = () => {
    const value = parseCtc(ctc.value);
    const ptax = Number(tax.value || 0);
    const ptaxOk = Number.isFinite(ptax) && ptax >= 0 && ptax <= 2500;
    if (ptaxOk) tax.removeAttribute("aria-invalid");
    else tax.setAttribute("aria-invalid", "true");
    if (value === null) {
      ctc.removeAttribute("aria-invalid");
      output.replaceChildren(element("p", form.dataset.e, "e"));
      return;
    }
    const ctcOk = value > 0 && value <= IN_MAX_CTC;
    if (ctcOk) ctc.removeAttribute("aria-invalid");
    else ctc.setAttribute("aria-invalid", "true");
    if (!ctcOk || !ptaxOk) {
      output.replaceChildren(element("p", form.dataset.x, "x"));
      return;
    }
    const pay = inHand(value, { pf: pf.value as PfBasis, professionalTax: ptax });
    const list = element("dl");
    const rows = [pay.month, pay.oldMonth, pay.year, pay.newRegime.tax, pay.employeePf, pay.gross];
    rows.forEach((amount, index) => {
      const line = element("div");
      line.append(element("dt", labels[index] ?? ""), element("dd", rupees(amount)));
      list.append(line);
    });
    output.replaceChildren(list, element("p", form.dataset.n));
  };

  form.addEventListener("input", render);
  form.addEventListener("change", render);
  form.addEventListener("submit", (event) => event.preventDefault());
  render();
}

if (typeof document !== "undefined") {
  const form = document.querySelector<HTMLFormElement>("form[data-l][data-x]");
  if (form) startInHand(form);
}
