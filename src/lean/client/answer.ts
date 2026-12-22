// Runs a calculator's form on the pay pages (Calculator in src/lean/pages/salary-parts.tsx), whose answer the page
// prints before any script does. On every change `work` reads the fields, by name, and gives back each row's text by
// its data-k and the small print; or null while something is missing, and then every row keeps its place with a dash.
// What is wrong with a field goes on the line under that field, in place of its help, and the rows have dashes too.
import { parseAmount } from "@/features/salaries/lib/parse-amount";
import { fmt } from "@/i18n/fmt";

export type Fields = Partial<Record<string, string>>;
export type Shown =
  // `example`: worked out from the amount in the empty box, not one of the visitor's own. `twin`: the row to leave out,
  // which only says the main answer again.
  | { rows: Partial<Record<string, string>>; note: string; example?: boolean; twin?: string }
  // `wrong`: the field that is out of range, and what to say about it.
  | { wrong: string; text: string | undefined }
  | null;

const NONE = "–";

// An amount with a decimal comma, as Brazil and Spain write it.
export const parseComma = (text: string) => parseAmount(text, ",");

// `read` is how `work` reads an amount: null for a text that isn't one.
export function runForm(
  form: HTMLFormElement,
  work: (fields: Fields) => Shown,
  read: (text: string) => number | null = parseAmount,
): void {
  const cells = form.querySelectorAll<HTMLElement>("[data-k]");
  const note = form.querySelector<HTMLElement>(".nn");
  const inputs = form.querySelectorAll("input");
  if (!note) return;
  const { e: missing = "", limits = "", whole = "", number = "", order = "" } = form.dataset;
  const half = note.parentElement!;
  const tall = half.offsetHeight;

  // What to say about each field that is wrong, by its name.
  const problems = (shown: Shown): Map<string, string | undefined> => {
    const wrong = new Map<string, string | undefined>();
    if (shown && "wrong" in shown) wrong.set(shown.wrong, shown.text);
    let example = "";
    let day = "";
    let undated = false;
    let pay: [name: string, text: string] | undefined;
    for (const { name, type, value, min, max, validity, placeholder, defaultValue } of inputs) {
      const text = value.trim();
      if (type === "number") {
        if (!validity.valid)
          wrong.set(name, validity.stepMismatch ? whole : fmt(limits, { min, max }));
      } else if (type === "date") {
        // Of two days, the later one comes second. A missing one is not wrong yet.
        if (text && text < day) wrong.set(name, order);
        undated ||= !text;
        day = text;
      } else if (type === "text") {
        // The amount it shows or starts with, or the one above it.
        example = [placeholder, defaultValue].find((own) => Number(own) !== 0) ?? example;
        const say = fmt(number, { example });
        pay ??= [name, text && say];
        if (/^\D*[-–−]/.test(text) || (text && !/^[0.,\s]+$/.test(text) && read(text) === null))
          wrong.set(name, say);
      }
    }
    // Nothing is missing or wrong, and still no answer: the pay itself, the first amount, is 0.
    if (!shown && !wrong.size && !undated && pay?.[1]) wrong.set(...pay);
    return wrong;
  };

  const render = () => {
    const shown = work(Object.fromEntries(new FormData(form)) as Fields);
    const wrong = problems(shown);
    for (const input of inputs) {
      const error = wrong.get(input.name) ?? "";
      if (wrong.has(input.name)) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
      const line = form.querySelector(`#h-${input.name} > .er`);
      if (line && line.textContent !== error) line.textContent = error;
    }
    const given = !wrong.size && shown && "rows" in shown ? shown : null;
    // With dashes the rows can be shorter, so their half keeps the height it came with and nothing under it moves.
    half.style.minHeight = given ? "" : `${Math.min(half.offsetHeight, tall)}px`;
    for (const cell of cells) {
      const key = cell.dataset.k ?? "";
      cell.textContent = given?.rows[key] ?? NONE;
      if (given && cell.tagName === "DD") cell.parentElement!.hidden = key === given.twin;
    }
    note.textContent = given ? given.note : wrong.size ? "" : missing;
    form.classList.toggle("xm", given?.example === true);
  };

  form.addEventListener("input", render);
  form.addEventListener("change", render);
  form.addEventListener("submit", (event) => event.preventDefault());
  render();
}

// Amounts by name, each written by `format`.
export const written = (format: Intl.NumberFormat, amounts: Record<string, number>) =>
  Object.fromEntries(Object.entries(amounts).map(([key, value]) => [key, format.format(value)]));
