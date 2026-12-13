import { all, firstBlock, firstText, oneLine, parentOf, type Page, type PageNode } from "./dom";
import type { PostFields } from "./post";

// Job boards Otto reaches only through "open on every job site" whose search page shows the chosen job in a
// panel beside the list (a split view, like LinkedIn's and Indeed's search). The panel's job is the page's post,
// under its own address, and a new pick in the list is a new post.

type BoardPost = PostFields & { url: string };

type SplitBoard = {
  host: RegExp;
  // The list with its panel: Otto keeps the last job shown while the panel loads the next.
  isList: (url: URL) => boolean;
  read: (page: Page, url: URL) => BoardPost | null;
};

const CONFIDENTIAL = /^company name confidential$/i;

const sameWords = (a: string, b: string) =>
  a.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "") ===
  b.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

// foundit (foundit.in, .sg, .my, .id, .hk, .com.ph): a Vue app. The panel is #jdSection; the picked card in the
// list is ".cardContainer.activeCard", its id the job's id, and the job's own page is /seeker/job-details?id=<id>.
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
    // The picked card names the job's id. Right after a new pick the panel can still show the last job:
    // the card with the panel's title wins then, so the id always belongs to the job shown.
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

function parse(input: string): URL | null {
  try {
    const url = new URL(input);
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

function boardOf(url: URL): SplitBoard | null {
  const host = url.hostname.toLowerCase();
  return BOARDS.find((board) => board.host.test(host)) ?? null;
}

// Whether the address is a split-view board's (watched for picks like a job site is).
export function isSplitBoard(input: string): boolean {
  const url = parse(input);
  return url !== null && boardOf(url) !== null;
}

// A split-view board's list page, where the job shown last stays while the next one loads.
export function isBoardList(input: string): boolean {
  const url = parse(input);
  const board = url ? boardOf(url) : null;
  return Boolean(url && board?.isList(url));
}

// The job a split-view board's panel shows, or null when this isn't one (or the panel is still loading).
export function readBoardPost(page: Page): BoardPost | null {
  const url = parse(page.url);
  const board = url ? boardOf(url) : null;
  return url && board ? board.read(page, url) : null;
}
