import { EXTENSION_LIMITS } from "@/features/extension/lib/types";
import { canonicalJobUrl, jobSiteOf, type JobSite } from "@/features/extension/lib/urls";
import { findJsonLdJob } from "@/features/jobs/lib/posting/jsonld";
import { readBoardPost } from "./boards";
import {
  all,
  attribute,
  blockText,
  deepAll,
  oneLine,
  textOf,
  type Page,
  type PageNode,
} from "./dom";
import { SITE_READERS } from "./sites";

// "form": an application form's own title and words, standing in until the job's post is found.
export type PostSource = "jsonld" | "page" | "readable" | "selection" | "form";

export type JobPost = {
  site: JobSite;
  url: string;
  title: string;
  company: string;
  location: string;
  text: string;
  source: PostSource;
};

export type PostFields = Partial<Pick<JobPost, "title" | "company" | "location" | "text">>;

export type SiteReader = {
  isJobPage: (url: URL) => boolean;
  read: (page: Page) => PostFields;
  // Single-page sites keep an old job's JSON-LD after moving on, so what the page shows wins there.
  pageFirst?: boolean;
};

export function readJsonLd(root: PageNode): PostFields | null {
  const blocks = all(root, 'script[type="application/ld+json"]').map(
    (node) => node.textContent ?? "",
  );
  const job = blocks.length > 0 ? findJsonLdJob(blocks) : null;
  if (!job) return null;
  return {
    title: job.title ?? "",
    company: job.company ?? "",
    location: job.location ?? "",
    text: job.text,
  };
}

const SKIP = new Set([
  "NAV",
  "HEADER",
  "FOOTER",
  "ASIDE",
  "FORM",
  "SCRIPT",
  "STYLE",
  "NOSCRIPT",
  "SVG",
]);
const BLOCKS = new Set(["P", "LI", "UL", "OL", "H2", "H3", "H4", "BLOCKQUOTE", "TABLE", "PRE"]);

// The element whose own paragraphs and lists hold the most text: usually the post itself.
export function largestBlock(root: PageNode): PageNode | null {
  let best: PageNode | null = null;
  let bestScore = 0;
  const visit = (node: PageNode, depth: number) => {
    if (depth > 40 || SKIP.has(node.tagName)) return;
    let score = 0;
    for (const child of Array.from(node.children)) {
      if (BLOCKS.has(child.tagName)) score += oneLine(child.textContent).length;
    }
    if (score > bestScore) {
      best = node;
      bestScore = score;
    }
    for (const child of Array.from(node.children)) visit(child, depth + 1);
  };
  visit(root, 0);
  return bestScore >= 200 ? best : null;
}

export function readReadable(root: PageNode, tab = ""): PostFields {
  const block = largestBlock(root);
  return {
    title: headingTitle(root, tab),
    text: block ? blockText(block) : "",
  };
}

// The heading the tab's title starts with: a career site's first h1 is often its company ("RethinkFirst").
function headingTitle(root: PageNode, tab: string): string {
  const first = oneLine(root.querySelector("h1")?.textContent);
  const start = oneLine(tab).toLowerCase();
  if (!start) return first;
  const match = all(root, "h1, h2")
    .map((node) => oneLine(node.textContent))
    .find((text) => text.length > 3 && start.startsWith(text.toLowerCase()));
  return match ?? first;
}

const sameTitle = (a: string, b: string) =>
  a.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "") ===
  b.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

function pick(...values: (string | undefined)[]): string {
  return values.find((value) => value && value.trim())?.trim() ?? "";
}

function finish(
  site: JobSite,
  url: string,
  fields: PostFields,
  source: PostSource,
): JobPost | null {
  const text = (fields.text ?? "").trim().slice(0, EXTENSION_LIMITS.postChars);
  const title = oneLine(fields.title).slice(0, EXTENSION_LIMITS.titleChars);
  if (text.length < EXTENSION_LIMITS.minPostChars || !title) return null;
  return {
    site,
    url: canonicalJobUrl(url) ?? url,
    title,
    // Workday names the legal entity: "2100 NVIDIA USA".
    company: oneLine(fields.company)
      .replace(/^\d{2,}\s+(?=\p{L})/u, "")
      .slice(0, EXTENSION_LIMITS.companyChars),
    location: oneLine(fields.location).slice(0, EXTENSION_LIMITS.locationChars),
    text,
    source,
  };
}

// JSON-LD first, then the site's own selectors, then the page's largest block of text.
export function readPost(page: Page): JobPost | null {
  const url = new URL(page.url);
  const site = jobSiteOf(page.url);
  const reader = site === "other" ? null : SITE_READERS[site];
  if (reader && !reader.isJobPage(url)) return null;
  const ld = readJsonLd(page.root);
  const own = reader ? reader.read(page) : {};
  const stale = Boolean(ld?.title && own.title && !sameTitle(ld.title, own.title));
  const declared = stale ? null : ld;
  const [first, second] = reader?.pageFirst || !declared ? [own, declared ?? {}] : [declared, own];
  const merged: PostFields = {
    title: pick(first.title, second.title),
    company: pick(first.company, second.company),
    location: withWorkMode(page.root, pick(first.location, second.location)),
    text: pick(
      (first.text?.length ?? 0) >= EXTENSION_LIMITS.minPostChars ? first.text : undefined,
      second.text,
    ),
  };
  const source: PostSource =
    declared !== null && first === declared && declared.text ? "jsonld" : "page";
  const found = finish(site, page.url, merged, source);
  if (found || !reader) return found;
  const readable = readReadable(page.root, page.title);
  return finish(
    site,
    page.url,
    { ...merged, title: merged.title || readable.title, text: readable.text },
    "readable",
  );
}

// Any other page: only a JobPosting the page declares itself, or the text the person selects.
export function readDeclaredPost(page: Page): JobPost | null {
  const ld = readJsonLd(page.root);
  if (!ld) return null;
  const location = withWorkMode(page.root, ld.location ?? "");
  return finish(jobSiteOf(page.url), page.url, { ...ld, location }, "jsonld");
}

const WORK_MODE = /\b(remote|hybrid)\b/i;
const SAYS_MODE = /\b(?:remote|hybrid|on-?site|in[- ]office)\b/i;

// JSON-LD often names only the office; the page's own place line ("Berlin, Berlin (Remote)") says how the work is done.
function withWorkMode(root: PageNode, location: string): string {
  if (!location || SAYS_MODE.test(location)) return location;
  const city = (location.split(",")[0] ?? "").trim().toLowerCase();
  if (city.length < 3) return location;
  for (const node of all(root, "span, div, li, p, dd, td")) {
    if (node.children.length > 0) continue;
    const text = oneLine(node.textContent);
    if (text.length > 80 || !text.toLowerCase().includes(city)) continue;
    const mode = WORK_MODE.exec(text)?.[1];
    if (mode) return `${mode[0]!.toUpperCase()}${mode.slice(1).toLowerCase()} · ${location}`;
  }
  return location;
}

function readMicrodata(root: PageNode): PostFields | null {
  const scope = root.querySelector("[itemtype*='JobPosting']");
  if (!scope) return null;
  const prop = (name: string) => oneLine(scope.querySelector(`[itemprop='${name}']`)?.textContent);
  const organization = scope.querySelector("[itemprop='hiringOrganization']");
  const description = scope.querySelector("[itemprop='description']");
  return {
    title: prop("title"),
    company: oneLine(
      organization?.querySelector("[itemprop='name']")?.textContent ?? organization?.textContent,
    ),
    location: prop("jobLocation"),
    text: description ? blockText(description) : "",
  };
}

// A page Otto found a job on by itself (detect.ts): what it declares, else its title and largest block of text.
export function readPagePost(page: Page): JobPost | null {
  const site = jobSiteOf(page.url);
  // A board's split view: the panel's job, under its own address.
  const board = readBoardPost(page);
  if (board) return finish(site, board.url, board, "page");
  const declared = readDeclaredPost(page);
  if (declared) return declared;
  const micro = readMicrodata(page.root);
  const found = micro ? finish(site, page.url, micro, "page") : null;
  if (found) return found;
  const readable = readReadable(page.root, page.title);
  const company = attribute(page.root, "meta[property='og:site_name']", "content");
  return finish(
    site,
    page.url,
    {
      title: micro?.title || bareless(readable.title ?? "", page.title) || page.title,
      company,
      text: readable.text,
    },
    "readable",
  );
}

const BARE_HEADING =
  /^(?:apply|apply now|application|application form|job application|apply for this (?:job|role|position)|submit (?:your )?application)$/i;

// "Apply" says nothing about the job: the tab's title does.
function bareless(heading: string, tabTitle: string): string {
  return heading && !BARE_HEADING.test(heading) ? heading : oneLine(tabTitle) || heading;
}

// A form with no post anywhere: its heading (or the tab's title) and its words, so the badge and Fill with Otto still show.
export function readFormPost(page: Page): JobPost | null {
  const title = bareless(oneLine(page.root.querySelector("h1")?.textContent), page.title);
  const company = attribute(page.root, "meta[property='og:site_name']", "content");
  const readable = readReadable(page.root, page.title).text;
  const body = page.root.querySelector("body") ?? page.root;
  // Words inside a form don't count as a post's text; its questions still say what the job is about,
  // web components' labels too.
  const questions = deepAll(body, "label, legend").map((node) => oneLine(textOf(node)));
  const text = readable || [blockText(body), ...new Set(questions)].filter(Boolean).join("\n");
  return finish(jobSiteOf(page.url), page.url, { title, company, text }, "form");
}

export function postFromSelection(page: Page, selected: string): JobPost | null {
  const text = selected.trim();
  if (text.length < EXTENSION_LIMITS.minPostChars) return null;
  const firstLine = oneLine(text.split(/\n/).find((line) => line.trim()) ?? "");
  const title =
    oneLine(page.root.querySelector("h1")?.textContent) || firstLine.slice(0, 120) || page.title;
  return finish(jobSiteOf(page.url), page.url, { title, text }, "selection");
}
