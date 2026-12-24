import { parseAmount } from "@/features/salaries/lib/parse-amount";
import { stepNumber } from "@/components/ui/step-number";
import { fmt } from "@/i18n/fmt";

export type Fields = Partial<Record<string, string>>;
export type Shown =
  | { rows: Partial<Record<string, string>>; note: string; example?: boolean; twin?: string }
  | { wrong: string; text: string | undefined }
  | null;

const NONE = "–";

export const sizeOf = (text = "") => (/^\D*[-–−]/.test(text) ? 0 : Number(text.replace(/\D/g, "")));

export const parseComma = (text: string) => parseAmount(text, ",");

export function runForm(
  form: HTMLFormElement,
  work: (fields: Fields) => Shown,
  read: (text: string) => number | null = parseAmount,
): void {
  const cells = form.querySelectorAll<HTMLElement>("[data-k]");
  const parts = form.querySelectorAll<HTMLElement>("[data-b]");
  const note = form.querySelector<HTMLElement>(".nn");
  const inputs = form.querySelectorAll("input");
  if (!note) return;
  const { e: missing = "", limits = "", whole = "", number = "", order = "" } = form.dataset;
  const half = note.parentElement!;
  const height = () => half.getBoundingClientRect().height;
  const tall = height();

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
        if (text && text < day) wrong.set(name, order);
        undated ||= !text;
        day = text;
      } else if (type === "text") {
        example = [placeholder, defaultValue].find((own) => Number(own) !== 0) ?? example;
        const say = fmt(number, { example });
        pay ??= [name, text && say];
        if (/^\D*[-–−]/.test(text) || (text && !/^[0.,\s]+$/.test(text) && read(text) === null))
          wrong.set(name, say);
      }
    }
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
    // With dashes the rows can be shorter, so their half keeps its height and nothing moves.
    half.style.minHeight = given ? "" : `${Math.min(height(), tall)}px`;
    for (const cell of cells) {
      const key = cell.dataset.k ?? "";
      cell.textContent = given?.rows[key] ?? NONE;
      if (given && cell.tagName === "DD") cell.parentElement!.hidden = key === given.twin;
    }
    for (const part of parts) {
      const size = sizeOf(given?.rows[part.dataset.b ?? ""]);
      part.style.flexGrow = `${size}`;
      part.hidden = !size;
    }
    note.textContent = given ? given.note : wrong.size ? "" : missing;
    form.classList.toggle("xm", given?.example === true);
  };

  form.addEventListener("click", ({ target }) => {
    const button = (target as Element).closest<HTMLElement>("[data-by]");
    if (button)
      stepNumber(button.parentElement!.querySelector("input"), button.dataset.by === "1" ? 1 : -1);
  });
  form.addEventListener("input", render);
  form.addEventListener("change", render);
  form.addEventListener("submit", (event) => event.preventDefault());
  render();
}

export const written = (format: Intl.NumberFormat, amounts: Record<string, number>) =>
  Object.fromEntries(Object.entries(amounts).map(([key, value]) => [key, format.format(value)]));
