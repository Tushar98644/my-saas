import { bulletInputId } from "@/components/studio/editor/focus";
import type { StudioStep } from "@/lib/store/resume-store";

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

export function matchesCard(): Element | null {
  return tagged("dashboard-matches");
}

export function extensionCard(): Element | null {
  return tagged("dashboard-extension");
}

export function setupList(): Element | null {
  return tagged("dashboard-setup");
}

export function setupStepCount(): number | null {
  const steps = Number(setupList()?.getAttribute("data-setup-steps"));
  return Number.isInteger(steps) && steps > 0 ? steps : null;
}

export function askButton(): Element | null {
  return tagged("dashboard-ask");
}

export function sectionLink(id: "jobs" | "applications"): Element | null {
  return tagged(`dashboard-${id}`);
}
