import { bulletInputId } from "@/features/studio/components/editor/focus";
import type { StudioStep } from "@/features/resume/lib/store/resume-store";

function isVisible(element: Element): boolean {
  return element.getClientRects().length > 0;
}

function firstVisible(elements: Iterable<Element>): Element | null {
  for (const element of elements) if (isVisible(element)) return element;
  return null;
}

function textOf(element: Element): string {
  return (element.textContent ?? "").replace(/\s+/g, " ").trim();
}

function byText(selector: string, matches: (text: string) => boolean): Element | null {
  const all = document.querySelectorAll(selector);
  return firstVisible([...all].filter((element) => matches(textOf(element))));
}

function tagged(id: string): Element | null {
  return firstVisible(document.querySelectorAll(`[data-tour="${id}"]`));
}

export function readTextPanel(): Element | null {
  return tagged("studio-read-text") ?? readTextSection() ?? readTextTab();
}

function readTextSection(): Element | null {
  const heading = byText("main section h2", (text) => text === "What hiring software reads");
  const section = heading?.closest("section");
  return section && isVisible(section) ? section : null;
}

function readTextTab(): Element | null {
  return tagged("studio-read-text-tab");
}

export function fixStepShown(): boolean {
  const field = document.querySelector(`main [id^="${bulletInputId("")}"]`);
  return field !== null || tagged("studio-tailor") !== null;
}

export function lineRow(lineIds: readonly string[]): Element | null {
  for (const id of lineIds) {
    const field = document.getElementById(bulletInputId(id));
    const row = field?.closest("li");
    if (field && row && isVisible(field)) return row;
  }
  return null;
}

// The button over the editor that hands Otto every weak line: at the top, so pointing at it scrolls nothing.
export function fixAllButton(): Element | null {
  return tagged("studio-fix-all");
}

export function fixWithOttoButton(row: Element): HTMLButtonElement | null {
  return row.querySelector<HTMLButtonElement>('button[data-tour="studio-fix-line"]:not(:disabled)');
}

function stepperButton(step: StudioStep): Element | null {
  return firstVisible(document.querySelectorAll(`nav button[data-step="${step}"]`));
}

export function tailorControl(): Element | null {
  return tagged("studio-tailor") ?? stepperButton("tailor");
}

export function downloadControl(): Element | null {
  return tagged("studio-download") ?? stepperButton("download");
}
