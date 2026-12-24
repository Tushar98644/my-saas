import { readBoardPost } from "./boards";
import {
  all,
  blockText,
  composedText,
  deepAll,
  hasShadowRoots,
  hostOf,
  oneLine,
  parentOf,
  scopeOf,
  textOf,
  type Page,
  type PageNode,
} from "./dom";

// Runs on every site once allowed, so it stays cheap and says no when unsure.

export type Detected =
  | { kind: "post"; via: "jsonld" | "microdata" | "ats" | "heuristic" | "board" }
  | { kind: "form" }
  | { kind: "frame" };

type Ats = { host: RegExp; job: RegExp };

const ATS_PAGES: readonly Ats[] = [
  // An embed names its job ("token=123"); one without it is described by the page around it.
  {
    host: /(?:^|\.)greenhouse\.io$/,
    job: /\/jobs\/\d+|\/embed\/job_app\?(?:.*&)?(?:token|gh_jid)=\d+/,
  },
  { host: /^jobs(?:\.eu)?\.lever\.co$/, job: /^\/[^/]+\/[0-9a-f-]{36}/i },
  { host: /^jobs\.ashbyhq\.com$/, job: /^\/[^/]+\/[0-9a-f-]{36}/i },
  { host: /\.myworkdayjobs\.com$|\.myworkdaysite\.com$/, job: /\/(?:job\/[^/]+|details)\/[^/]+/ },
  { host: /(?:^|\.)smartrecruiters\.com$/, job: /\/\d{6,}/ },
  { host: /^apply\.workable\.com$/, job: /\/j\/[0-9a-f]{6,}/i },
  { host: /(?:^|\.)icims\.com$/, job: /\/jobs\/\d+/ },
  { host: /(?:^|\.)taleo\.net$/, job: /jobdetail\.ftl|[?&]job=\d+|\/requisition\//i },
  {
    host: /(?:^|\.)(?:successfactors\.(?:com|eu)|sapsf\.(?:com|eu))$/,
    job: /career_job_req_id=\d+|\/job\/[^/]+\/\d+/i,
  },
  { host: /(?:^|\.)bamboohr\.com$/, job: /\/careers\/\d+/ },
  { host: /(?:^|\.)recruitee\.com$/, job: /^\/o\/[^/]+/ },
  { host: /(?:^|\.)teamtailor\.com$/, job: /\/jobs\/\d+/ },
  { host: /(?:^|\.)jobs\.personio\.(?:de|com)$/, job: /\/job\/\d+/ },
  { host: /(?:^|\.)applytojob\.com$/, job: /^\/apply\/[A-Za-z0-9]+/ },
  { host: /(?:^|\.)breezy\.hr$/, job: /^\/p\/[^/]+/ },
  { host: /(?:^|\.)jobvite\.com$/, job: /\/job\/[A-Za-z0-9]+/ },
  { host: /^ats\.rippling\.com$/, job: /\/jobs\/[0-9a-f-]{36}/i },
  { host: /^jobs\.gem\.com$/, job: /^\/[^/]+\/[A-Za-z0-9_-]{16,}/ },
  { host: /(?:^|\.)pinpointhq\.com$/, job: /\/postings\/[0-9a-f-]{36}/i },
  { host: /^jobs\.workable\.com$/, job: /^\/view\/[A-Za-z0-9]{10,}/ },
  { host: /(?:^|\.)oraclecloud\.com$/, job: /\/CandidateExperience\/.*\/job\/\d+/i },
  { host: /(?:^|\.)ultipro\.com$/, job: /OpportunityDetail\?.*opportunityId=/i },
  { host: /(?:^|\.)paylocity\.com$/, job: /\/Recruiting\/Jobs\/Details\/\d+/i },
  { host: /(?:^|\.)dayforcehcm\.com$/, job: /\/jobs\/\d+/ },
  { host: /(?:^|\.)adp\.com$/, job: /[?&]jobId=\d+/i },
  { host: /(?:^|\.)eightfold\.ai$/, job: /\/careers\/job\/\d+|[?&]pid=\d+/ },
];

const ATS_MARKUP = [
  "[data-automation-id='jobPostingDescription']",
  ".iCIMS_JobContent",
  ".iCIMS_InfoMsg_Job",
  "#requisitionDescriptionInterface",
  ".requisitionDescription",
  "span.jobdescription",
  ".jv-job-detail-description",
  "[data-ui='job-description']",
  ".posting-page .posting-headline",
  "#app_body #content",
];

const JOB_SEGMENT =
  /^(?:jobs?|careers?|career-opportunities|positions?|openings?|vacanc(?:y|ies)|opportunit(?:y|ies)|requisitions?|join-us|work-with-us|stellen(?:angebote?)?|jobangebote?|karriere|empleos?|ofertas?|vagas?|emplois?|offres?|offres-d-emploi|carrieres?|carreiras?|lavora-con-noi)$/i;
const JOB_HOST = /^(?:jobs?|careers?|karriere|empleos?|vagas|emplois)\./i;
const JOB_QUERY = /^(?:gh_jid|jobid|job_id|jobreqid|reqid|requisitionid|vacancyid|postingid)$/i;

const APPLY =
  /^(?:apply|apply now|apply for (?:this )?(?:job|role|position)|apply online|apply here|submit (?:your )?application|submit (?:your )?(?:resume|cv)|start (?:your )?application|easy apply|postuler|postuler maintenant|candidater|jetzt bewerben|bewerben|jetzt online bewerben|aplicar|aplicar ahora|postularse|postúlate|candidatar-se|candidatarse|inscrever-se|candidate-se)$/i;

const JOB_WORDS = [
  /responsibilit/i,
  /requirements?\b/i,
  /qualifications?\b/i,
  /what you(?:'|’)?ll do|what you will do/i,
  /about the (?:role|job|position|team)/i,
  /who you are|about you\b/i,
  /benefits|perks/i,
  /years? of (?:\w+ )?experience/i,
  /full[- ]time|part[- ]time|contract\b|internship/i,
  /salary|compensation|pay range/i,
  /job description|job summary|role overview/i,
  /aufgaben|anforderungen|ihr profil|dein profil/i,
  /requisitos|responsabilidades|funciones/i,
  /missions?\b|profil recherché|vos missions/i,
];

const NOT_A_JOB =
  /"@type"\s*:\s*\[?\s*"(?:Product|NewsArticle|Article|BlogPosting|Recipe|Event|Movie|Book|Review|FAQPage|Offer|ItemList)"/;
const JOB_POSTING = /"@type"\s*:\s*\[?\s*"JobPosting"/g;
const RESUME = /resum|résum|\bcv\b|curricul|lebenslauf/i;
const EMAIL = /e-?mail|correo|courriel/i;
const NAME =
  /(?:^|[^a-z])(?:(?:first|last|full|given|family|sur|legal)[-_ ]?name|name|nom|nombre|vorname|nachname|apellido|prénom|sobrenome)(?:$|[^a-z])/i;

const MAX_TEXT = 30_000;
const MIN_TEXT = 600;
const MAX_APPLY = 4;
const MAX_JOB_LINKS = 25;
const MIN_JOB_WORDS = 3;

function parse(url: string): URL | null {
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

const APPLY_STEP = /\/(?:apply|applications?(?:\/new)?)\/?$/i;

function atsJob(url: URL): boolean {
  const host = url.hostname.toLowerCase();
  if (APPLY_STEP.test(url.pathname)) return false;
  return ATS_PAGES.some((ats) => ats.host.test(host) && ats.job.test(url.pathname + url.search));
}

function jsonLdBlocks(root: PageNode): string[] {
  return all(root, 'script[type="application/ld+json"]').map((node) => node.textContent ?? "");
}

function declaredJobs(blocks: readonly string[]): number {
  return blocks.reduce((sum, block) => sum + (block.match(JOB_POSTING)?.length ?? 0), 0);
}

const HINTS = [
  "name",
  "id",
  "autocomplete",
  "placeholder",
  "aria-label",
  "accept",
  "data-automation-id",
  "data-testid",
  "label",
];

function controlHints(node: PageNode): string {
  const own = HINTS.map((name) => node.getAttribute(name) ?? "").join(" ");
  const host = hostOf(node);
  return host ? `${own} ${controlHints(host)}` : own;
}

function nearText(node: PageNode, depth = 3): string {
  let up: PageNode | null = node;
  for (let level = 0; level < depth && up && parentOf(up); level++) up = parentOf(up);
  if (!up) return "";
  return oneLine(hostOf(node) ? composedText(up) : up.textContent).slice(0, 400);
}

function labelFor(root: PageNode, node: PageNode): string {
  const id = node.getAttribute("id");
  if (!id) return "";
  const scope = scopeOf(node) ?? root;
  return oneLine(textOf(scope.querySelector(`label[for="${id.replace(/"/g, '\\"')}"]`)));
}

function looksLike(root: PageNode, node: PageNode, pattern: RegExp): boolean {
  return pattern.test(controlHints(node)) || pattern.test(labelFor(root, node));
}

// No password field: sign-in pages aren't applications.
export function applicationForm(root: PageNode): PageNode | null {
  const find = hasShadowRoots(root) ? deepAll : all;
  const scopes = find(root, "form");
  const body = root.querySelector("body") ?? root;
  for (const scope of [...scopes, body]) {
    if (find(scope, "input[type='password']").length > 0) continue;
    const files = find(scope, "input[type='file']");
    if (!files.some((file) => looksLike(root, file, RESUME) || RESUME.test(nearText(file))))
      continue;
    const inputs = find(scope, "input").filter((input) => {
      const type = (input.getAttribute("type") ?? "text").toLowerCase();
      return type === "text" || type === "email" || type === "";
    });
    const email = inputs.some(
      (input) =>
        (input.getAttribute("type") ?? "").toLowerCase() === "email" ||
        looksLike(root, input, EMAIL),
    );
    const name = inputs.some(
      (input) => !/user/i.test(controlHints(input)) && looksLike(root, input, NAME),
    );
    if (email && name) return scope;
  }
  return null;
}

function atsFrame(root: PageNode, base: URL): boolean {
  return all(root, "iframe[src]").some((frame) => {
    const src = frame.getAttribute("src") ?? "";
    try {
      return atsJob(new URL(src, base));
    } catch {
      return false;
    }
  });
}

function jobAddress(url: URL): boolean {
  if (JOB_HOST.test(url.hostname)) return url.pathname.split("/").filter(Boolean).length >= 1;
  for (const key of url.searchParams.keys()) if (JOB_QUERY.test(key)) return true;
  const parts = url.pathname.split("/").filter(Boolean);
  const at = parts.findIndex((part) => JOB_SEGMENT.test(part));
  return at >= 0 && at < parts.length - 1;
}

function applyButtons(root: PageNode): number {
  return all(root, "a, button, input[type='submit'], input[type='button'], [role='button']").filter(
    (node) => {
      const text = oneLine(node.textContent) || (node.getAttribute("value") ?? "");
      return text.length <= 40 && APPLY.test(text.replace(/[→›»!.]+$/u, "").trim());
    },
  ).length;
}

function jobLinks(root: PageNode, base: URL): number {
  const seen = new Set<string>();
  for (const link of all(root, "a[href]")) {
    const href = link.getAttribute("href") ?? "";
    try {
      const url = new URL(href, base);
      if (url.origin === base.origin && url.pathname !== base.pathname && jobAddress(url))
        seen.add(url.pathname);
    } catch {
      // Not an address.
    }
    if (seen.size > MAX_JOB_LINKS) break;
  }
  return seen.size;
}

function heuristicPost(root: PageNode, url: URL, blocks: readonly string[]): boolean {
  if (!jobAddress(url)) return false;
  if (blocks.some((block) => NOT_A_JOB.test(block))) return false;
  const ogType = (root.querySelector("meta[property='og:type']")?.getAttribute("content") ?? "")
    .toLowerCase()
    .trim();
  if (/^(?:product|video|music|book|profile)/.test(ogType)) return false;
  const wanted = ogType.startsWith("article") ? MIN_JOB_WORDS + 2 : MIN_JOB_WORDS;
  const title = oneLine(root.querySelector("h1")?.textContent);
  if (title.length < 3 || title.length > 150) return false;
  const applies = applyButtons(root);
  if (applies < 1 || applies > MAX_APPLY) return false;
  const body = root.querySelector("body") ?? root;
  const text = oneLine(blockText(body)).slice(0, MAX_TEXT);
  if (text.length < MIN_TEXT) return false;
  if (JOB_WORDS.filter((word) => word.test(text)).length < wanted) return false;
  return jobLinks(root, url) <= MAX_JOB_LINKS;
}

function hasAtsMarkup(root: PageNode): boolean {
  return (
    ATS_MARKUP.some((selector) => root.querySelector(selector) !== null) &&
    oneLine(root.querySelector("h1, h2")?.textContent).length > 0
  );
}

export function detectJobPage(page: Page, framed = false): Detected | null {
  const url = parse(page.url);
  if (!url || (url.protocol !== "https:" && url.protocol !== "http:")) return null;
  const root = page.root;
  if (!framed && readBoardPost(page)) return { kind: "post", via: "board" };
  if (!framed && atsFrame(root, url)) return { kind: "frame" };
  const blocks = jsonLdBlocks(root);
  const declared = declaredJobs(blocks);
  if (declared === 1) return { kind: "post", via: "jsonld" };
  if (all(root, "[itemtype*='JobPosting']").length === 1) return { kind: "post", via: "microdata" };
  if (applicationForm(root)) return { kind: "form" };
  if (declared > 1) return null;
  if (atsJob(url) || hasAtsMarkup(root)) return { kind: "post", via: "ats" };
  if (framed) return null;
  return heuristicPost(root, url, blocks) ? { kind: "post", via: "heuristic" } : null;
}
