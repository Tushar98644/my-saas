import { fmt } from "@/i18n/fmt";
import type { HiringSystemId } from "@/features/jobs/lib/ats/types";
import { jobLinkLine, readJobLink, type JobLinkWords, type SystemNames } from "@/content/job-link";

export function startJobLink(form: HTMLFormElement): void {
  const input = form.querySelector("input");
  const note = form.nextElementSibling;
  const line = note?.querySelector("p[aria-live]");
  if (!input || !note || !line) return;
  const system = form.dataset.s as HiringSystemId;
  const words = JSON.parse(form.dataset.w ?? "{}") as JobLinkWords;
  const names = JSON.parse(form.dataset.n ?? "{}") as SystemNames;
  const guides = form.dataset.g ?? "/ats/";
  const update = () => {
    const read = readJobLink(input.value);
    line.textContent = jobLinkLine(read, system, names, words);
    note.querySelector("div")?.remove();
    if (read.kind !== "system" || read.id === system) return;
    const more = document.createElement("div");
    const link = document.createElement("a");
    link.href = `${guides}${read.id}`;
    link.textContent = fmt(words.readGuide, { name: names[read.id] });
    more.append(link);
    note.append(more);
  };
  input.addEventListener("input", update);
  update();
}

if (typeof document !== "undefined") {
  const form = document.querySelector<HTMLFormElement>("form[data-s]");
  if (form) startJobLink(form);
}
