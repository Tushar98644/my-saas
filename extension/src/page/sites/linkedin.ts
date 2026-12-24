import { all, firstBlock, firstScope, firstText, oneLine, type PageNode } from "../dom";
import type { SiteReader } from "../post";

// Signed-in LinkedIn can't be saved as a fixture: each field tries the current names, then older.
const PANE = [
  ".jobs-search__job-details--container",
  ".jobs-search__job-details",
  ".job-view-layout",
  ".jobs-details",
  "main",
];
const TITLE = [
  ".job-details-jobs-unified-top-card__job-title h1",
  ".job-details-jobs-unified-top-card__job-title",
  ".jobs-unified-top-card__job-title",
  ".top-card-layout__title",
  ".topcard__title",
  "h1",
];
const COMPANY = [
  ".job-details-jobs-unified-top-card__company-name a",
  ".job-details-jobs-unified-top-card__company-name",
  ".jobs-unified-top-card__company-name a",
  ".jobs-unified-top-card__company-name",
  ".topcard__org-name-link",
  "a[data-tracking-control-name='public_jobs_topcard-org-name']",
];
const LOCATION = [
  ".job-details-jobs-unified-top-card__primary-description-container .tvm__text",
  ".job-details-jobs-unified-top-card__tertiary-description-container .tvm__text",
  ".job-details-jobs-unified-top-card__bullet",
  ".jobs-unified-top-card__bullet",
  ".topcard__flavor--bullet",
];
const WORKPLACE = [
  ".job-details-fit-level-preferences button",
  ".job-details-preferences-and-skills__pill",
  ".jobs-unified-top-card__workplace-type",
];
const TEXT = [
  "#job-details",
  ".jobs-description__content .jobs-box__html-content",
  ".jobs-description-content__text",
  ".jobs-description__container",
  ".show-more-less-html__markup",
  ".description__text",
];

function workplace(pane: Parameters<typeof all>[0]): string {
  for (const node of all(pane, WORKPLACE.join(", "))) {
    const word = /\b(Remote|Hybrid|On-site)\b/i.exec(oneLine(node.textContent))?.[1];
    if (word) return word;
  }
  return "";
}

// The 2026 layout has no stable class names, so the tab's title and test ids are read.
const BOX = "[data-testid='expandable-text-box']";
const WORK = /^(Remote|Hybrid|On-site)$/i;

function fromTab(tab: string): { title: string; company: string } | null {
  const parts = oneLine(tab)
    .replace(/^\(\d+\+?\)\s*/, "")
    .split(" | ");
  if (parts.length < 3 || parts.at(-1) !== "LinkedIn") return null;
  return { title: parts[0] ?? "", company: parts[1] ?? "" };
}

function aside(node: PageNode): boolean {
  for (let up: PageNode | null = node; up; up = up.parentElement) {
    if (up.getAttribute("data-testid") === "expandable-text-box") return true;
    if ((up.getAttribute("componentkey") ?? "").startsWith("job-card")) return true;
  }
  return false;
}

const lineOf = (node: PageNode) =>
  all(node, "p")
    .map((n) => oneLine(n.textContent))
    .find((t) => t.includes(" · ") && !/^promoted\b/i.test(t));

function topCard(root: PageNode, title: string): PageNode | null {
  for (const named of all(root, "p, a, h1, h2, span")) {
    if (oneLine(named.textContent) !== title || aside(named)) continue;
    let node: PageNode | null = named;
    for (let up = 0; node && up < 8; up++, node = node.parentElement) {
      if (lineOf(node)) return node;
    }
  }
  return null;
}

function workplaceNear(card: PageNode): string {
  let node: PageNode | null = card;
  for (let up = 0; node && up < 4 && (node.textContent ?? "").length < 1_000; up++) {
    const word = all(node, "a, button, span")
      .map((n) => oneLine(n.textContent))
      .find((t) => WORK.test(t));
    if (word) return word;
    node = node.parentElement;
  }
  return "";
}

function readNew(root: PageNode, tab: string) {
  const named = fromTab(tab);
  if (!named?.title) return null;
  // The tab's title must match what the page shows, so a stale tab never names another job.
  const card = topCard(root, named.title);
  if (!card) return null;
  return {
    title: named.title,
    company: named.company,
    location: [workplaceNear(card), lineOf(card)?.split(" · ")[0] ?? ""]
      .filter(Boolean)
      .join(" · "),
    text: firstBlock(root, [BOX]),
  };
}

export const linkedin: SiteReader = {
  isJobPage: (url) =>
    /^\/jobs\/view\/(?:[^/]*?-)?\d{6,}/.test(url.pathname) ||
    (url.pathname.startsWith("/jobs/") &&
      /^\d{6,}$/.test(url.searchParams.get("currentJobId") ?? "")),
  pageFirst: true,
  read: ({ root, title: tab }) => {
    const pane = firstScope(root, PANE);
    if (!firstText(pane, TITLE)) {
      const found = readNew(root, tab);
      if (found) return found;
    }
    const place = firstText(pane, LOCATION).split(" · ")[0] ?? "";
    const where = workplace(pane);
    return {
      title: firstText(pane, TITLE),
      company: firstText(pane, COMPANY),
      location: [where, place].filter(Boolean).join(" · "),
      text: firstBlock(pane, TEXT),
    };
  },
};
