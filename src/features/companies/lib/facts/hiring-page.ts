import type { Fetcher, Hiring } from "./refresh";
import { registrable } from "./domain";
import { BOARD_RATIO, ICON_RATIO, logoPicture } from "./logo";

// The page a company keeps on its hiring system, where it puts its own logo and often its website. Read by the
// company refresh under the same rules as a company's site (fetch.ts), and only when the page is that company's.

const host = (token: string, shared: string) =>
  token.includes(".") ? token : `${token}.${shared}`;

export type HiringPage = { url: string; picture?: true; accept?: string };
const JSON_PAGE = { accept: "application/json" };

// The page's address; picture when the system serves the logo itself there.
export function hiringPage({ source, token }: Hiring): HiringPage | null {
  if (!/^[\w.%/-]+$/.test(token)) return null;
  switch (source) {
    case "ashby":
      return { url: `https://jobs.ashbyhq.com/${token}` };
    case "greenhouse":
      return { url: `https://job-boards.greenhouse.io/${token}` };
    case "lever":
      return { url: `https://jobs.lever.co/${token}` };
    case "teamtailor":
      return { url: `https://${host(token, "teamtailor.com")}/` };
    case "recruitee":
      return { url: `https://${host(token, "recruitee.com")}/` };
    case "personio":
      return { url: `https://${host(token, "jobs.personio.de")}/` };
    case "jazzhr":
      return { url: `https://${host(token, "applytojob.com")}/apply` };
    case "workable":
      return { url: `https://apply.workable.com/api/v1/accounts/${token}`, ...JSON_PAGE };
    case "pinpoint":
      return { url: `https://${host(token, "pinpointhq.com")}/` };
    // The Swedish public employment service: the token is one of the company's ads.
    case "jobtech":
      return { url: `https://jobsearch.api.jobtechdev.se/ad/${token}`, ...JSON_PAGE };
    case "workday": {
      const [tenant, site] = token.split("/");
      return tenant && site
        ? { url: `https://${tenant}.myworkdayjobs.com/${site}/assets/logo`, picture: true }
        : null;
    }
    default:
      return null;
  }
}

// Where each system keeps the company's picture, the square one first. Never the system's own logo.
const LOGOS: Record<string, RegExp[]> = {
  ashby: [/"logoSquareImageUrl":"(https:[^"]+)"/, /"logoWordmarkImageUrl":"(https:[^"]+)"/],
  greenhouse: [
    /(https:\/\/[\w-]+\.cdn\.greenhouse\.io\/external_greenhouse_job_boards\/logos\/[^"'\\\s<>]+)/,
  ],
  lever: [/(https:\/\/lever-client-logos\.[^"'\\\s<>]+)/],
  teamtailor: [
    /(https:\/\/images\.teamtailor-cdn\.com\/images\/[^"'\\\s<>]+\/logotype-v\d+\/[^"'\\\s<>]+)/,
  ],
  recruitee: [/<img\b[^>]*\bnavigation-logo-image\b[^>]*\bsrc="(https:[^"]+)"/],
  jazzhr: [
    /src="((?:https:)?\/\/s3\.amazonaws\.com\/resumator\/customer_[^"'\\\s<>]+\/logos\/[^"'\\\s<>]+)"/,
  ],
  workable: [/"logo":"(https:\/\/workablehr\.s3\.amazonaws\.com\/[^"]+)"/],
  pinpoint: [
    /<img\b[^>]*\bsrc="(https:\/\/app\.pinpointhq\.com\/rails\/active_storage\/representations\/[^"]+)"/,
  ],
  jobtech: [/"logo_url":\s*"(https:[^"]+)"/],
  personio: [/(https:\/\/assets\.cdn\.personio\.de\/logos\/[^"'\\\s<>]+)/],
};

export function hiringLogos(source: string, html: string): string[] {
  const found = (LOGOS[source] ?? []).map((place) =>
    place
      .exec(html)?.[1]
      ?.replace(/\\u002[fF]/g, "/")
      .replace(/\\\//g, "/")
      .replace(/&amp;/g, "&")
      .replace(/^\/\//, "https://"),
  );
  return [...new Set(found.filter((url): url is string => Boolean(url)))];
}

// The website the company gave its hiring system, or its own careers site when the system sends visitors on to it: the
// company's word, so it need not read like its name.
const WEBSITES: Record<string, RegExp> = {
  ashby: /"publicWebsite":"(https?:[^"]+)"/,
  greenhouse: /"logo":\{"href":"(https?:[^"]+)"/,
  workable: /"url":"(https?:[^"]+)"/,
  jobtech: /"employer":\s*\{[^{}]*"url":\s*"(https?:[^"]+)"/,
};

export function statedDomain(source: string, html: string, page: URL): string | null {
  const own = source === "jobtech" ? null : registrable(page.hostname);
  if (own) return own;
  const given = WEBSITES[source]?.exec(html);
  try {
    return given ? registrable(new URL(given[1]!.replace(/\\\//g, "/")).hostname) : null;
  } catch {
    return null;
  }
}

const SYSTEMS =
  "(?:greenhouse\\.io|lever\\.co|ashbyhq\\.com|myworkdayjobs\\.com|workable\\.com|applytojob\\.com|pinpointhq\\.com|teamtailor\\.com|recruitee\\.com|personio\\.(?:de|com))";

// Whether a page links to this very hiring page, which says whose site it is.
export function linksToHiring(html: string, { token }: Hiring): boolean {
  const id = token.split("/")[0]!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (id.length < 3) return false;
  return new RegExp(
    `\\b${id}\\.(?:jobs\\.)?${SYSTEMS}|${SYSTEMS}/[^"'\\s<>]{0,60}\\b${id}(?![\\w-])`,
    "i",
  ).test(html.replace(/\\\//g, "/"));
}

export type HiringLogo = { picture: Buffer; square: boolean };

// The first of these pictures that can be used; a square one wins over a written name.
export async function readHiringLogo(
  pictures: readonly (string | Buffer)[],
  fetcher: Fetcher,
  ratio = BOARD_RATIO,
): Promise<HiringLogo | null> {
  let wide: Buffer | null = null;
  for (const item of pictures)
    try {
      const bytes =
        typeof item === "string" ? (await fetcher.page(item, { accept: "image/*" })).bytes : item;
      if (!bytes) continue;
      const square = await logoPicture(bytes, ICON_RATIO);
      if (square) return { picture: square, square: true };
      wide ??= await logoPicture(bytes, ratio);
    } catch {
      // Missing or not allowed: the next one.
    }
  return wide && { picture: wide, square: false };
}
