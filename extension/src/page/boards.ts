import { webUrl } from "@/features/extension/lib/urls";
import { all, firstBlock, firstText, oneLine, parentOf, type Page, type PageNode } from "./dom";
import type { PostFields } from "./post";

type BoardPost = PostFields & { url: string };

type SplitBoard = {
  host: RegExp;
  isList: (url: URL) => boolean;
  read: (page: Page, url: URL) => BoardPost | null;
};

const CONFIDENTIAL = /^company name confidential$/i;

const sameWords = (a: string, b: string) =>
  a.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "") ===
  b.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

// foundit (a Vue app): the picked card's id is the job's id.
const foundit: SplitBoard = {
  host: /(?:^|\.)foundit\.(?:[a-z]{2}|com\.[a-z]{2})$/,
  isList: (url) => /^\/(?:srp|search)\//.test(url.pathname),
  read: ({ root }, url) => {
    const pane = root.querySelector("#jdSection");
    if (!pane) return null;
    const title = firstText(pane, [".jdTitle", "h1"]);
    if (!title) return null;
    const company = firstText(pane, [".jdCompanyName"]);
    const place = pane.querySelector(".jdHighlights .mqfisrp-location");
    // Right after a pick the panel can still show the last job, so the title must match the card.
    const active = root.querySelector(".cardContainer.activeCard");
    const shows = (card: PageNode | null) =>
      card !== null && sameWords(firstText(card, [".jobTitle"]), title);
    const card = shows(active) ? active : (all(root, ".cardContainer").find(shows) ?? active);
    const id = card?.getAttribute("id") ?? "";
    return {
      title,
      company: CONFIDENTIAL.test(company) ? "" : company,
      location: place ? oneLine(parentOf(place)?.textContent) : "",
      text: firstBlock(pane, [".jobDescInfoNew", "#jobDescription", ".jdContent"]),
      url: /^\d{4,}$/.test(id) ? `${url.origin}/seeker/job-details?id=${id}` : url.href,
    };
  },
};

const BOARDS: readonly SplitBoard[] = [foundit];

function boardOf(url: URL): SplitBoard | null {
  const host = url.hostname.toLowerCase();
  return BOARDS.find((board) => board.host.test(host)) ?? null;
}

export function isSplitBoard(input: string): boolean {
  const url = webUrl(input);
  return url !== null && boardOf(url) !== null;
}

export function isBoardList(input: string): boolean {
  const url = webUrl(input);
  const board = url ? boardOf(url) : null;
  return Boolean(url && board?.isList(url));
}

export function readBoardPost(page: Page): BoardPost | null {
  const url = webUrl(page.url);
  const board = url ? boardOf(url) : null;
  return url && board ? board.read(page, url) : null;
}
