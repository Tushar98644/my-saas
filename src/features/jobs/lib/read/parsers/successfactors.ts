import { countryName, isCountryCode } from "@/features/eligibility/lib/places";
import { citiesNamed, cityKey } from "@/features/jobs/lib/geo/cities";
import { areaNamed } from "@/features/jobs/lib/geo/geocode";
import { decodeEntities, htmlToText } from "@/features/jobs/lib/posting/html";
import { FeedShapeError, httpsLink, REMOTE_WORDS, type RawJob } from "./shared";

// An employer's SAP SuccessFactors career site (Recruiting Marketing / Career Site Builder), on the employer's own host
// (`jobdetails.nestle.com`, `basf.jobs`). robots.txt allows `/search/` and `/job/` and disallows `/services/`, so the
// list is the search page (newest first, 10 or so a page: title, place, date, link) and the post is the job's own page.
// `/sitemal.xml`, the site's job feed for search engines (Google Base RSS), adds the post text for the jobs it carries
// (docs/job-sources.md).

export const sfSearchUrl = (host: string, startrow = 0) =>
  `https://${host}/search/?q=&sortColumn=referencedate&sortDirection=desc&startrow=${startrow}`;

export const sfFeedUrl = (host: string) => `https://${host}/sitemal.xml`;

export type SfPage = { jobs: RawJob[]; total: number | null };

const MONTHS: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

// The search page's date as the site's language writes it: "Dec 20, 2026", "20 Dec 2026", "20.12.2026", "2026-12-20".
// A day-month order that can't be told apart ("03/04/2026") is no date.
export function sfDate(text: string): number | null {
  const value = text.trim();
  const utc = (y: number, m: number, d: number) =>
    m >= 0 && m < 12 && d >= 1 && d <= 31 && y >= 2000 && y < 2100 ? Date.UTC(y, m, d) : null;
  let match = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(value);
  if (match) return utc(+match[1]!, +match[2]! - 1, +match[3]!);
  match = /^([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})$/.exec(value);
  if (match) return utc(+match[3]!, MONTHS[match[1]!.toLowerCase()] ?? -1, +match[2]!);
  match = /^(\d{1,2})\.?\s+([A-Za-z]{3})[a-z]*\.?,?\s+(\d{4})$/.exec(value);
  if (match) return utc(+match[3]!, MONTHS[match[2]!.toLowerCase()] ?? -1, +match[1]!);
  match = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(value);
  if (match) return utc(+match[3]!, +match[2]! - 1, +match[1]!);
  match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
  if (match) {
    const [a, b] = [+match[1]!, +match[2]!];
    if (a > 12) return utc(+match[3]!, b - 1, a);
    if (b > 12) return utc(+match[3]!, a - 1, b);
  }
  return null;
}

// What some sites write in place of the two-letter code.
const OTHER_CODES: Record<string, string> = Object.fromEntries(
  (
    "ARE AE,ARG AR,AUS AU,AUT AT,BEL BE,BRA BR,CAN CA,CHE CH,CHL CL,CHN CN,COL CO,CZE CZ,DEU DE,DNK DK,EGY EG,ESP ES," +
    "FIN FI,FRA FR,GBR GB,GRC GR,HKG HK,HUN HU,IDN ID,IND IN,IRL IE,ISR IL,ITA IT,JPN JP,KOR KR,LUX LU,MEX MX,MYS MY," +
    "NLD NL,NOR NO,NZL NZ,PHL PH,POL PL,PRT PT,ROU RO,SAU SA,SGP SG,SWE SE,THA TH,TUR TR,TWN TW,UK GB,USA US,VNM VN,ZAF ZA"
  )
    .split(",")
    .map((pair) => pair.split(" ")),
);

// The country a part of a place is, and its letters: "DE", "DE 55129" or "NZL".
function countryPart(part: string): { code: string; letters: string } | null {
  const letters = /^([A-Z]{2,3})(?: .*\d.*)?$/.exec(part)?.[1] ?? "";
  const code = OTHER_CODES[letters] ?? letters;
  return isCountryCode(code) ? { code, letters } : null;
}

// "St. Louis, MO, US, 63102" as "St. Louis, MO, United States": the place finder reads country names, and a bare
// "DE" after a city reads as Delaware. The postcode after the country goes.
export function sfPlace(location: string): string {
  const parts = location
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  const at = parts.findLastIndex((part) => countryPart(part) !== null);
  if (at < 0) return location;
  const { code, letters } = countryPart(parts[at]!)!;
  // The US state or Canadian province of the same two letters.
  const area = letters === code ? areaNamed(code.toLowerCase()) : null;
  // Alone it is the country (117 of 117 in 16 feeds), but few countries that share a US state's letters are sure.
  if (at === 0)
    return area?.country === "US" && !/^(?:DE|IN)$/.test(code) ? location : countryName(code);
  // A state without its country: "Atlanta, GA" isn't in Gabon. "Ontario, CA" stays Canada.
  const town = cityKey(parts[0]!);
  if (at === 1 && area && !areaNamed(town)) {
    const towns = citiesNamed(town);
    const inArea = towns.some((it) => it.country === area.country && it.admin === area.admin);
    if (inArea && !towns.some((it) => it.country === code))
      return [parts[0], code, countryName(area.country)].join(", ");
  }
  return [...parts.slice(0, at), countryName(code)].join(", ");
}

const clean = (text: string) =>
  decodeEntities(text.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();

const JOB_LINK = /<a\b[^>]*\bhref="(\/job\/[^"?#]*\/(\d{4,20})\/)"[^>]*>([\s\S]*?)<\/a>/;
const spanOf = (block: string, name: string) =>
  new RegExp(
    `<(?:span|div)\\b[^>]*\\bclass="${name}(?:\\s[^"]*)?"[^>]*>([\\s\\S]*?)</(?:span|div)>`,
  )
    .exec(block)?.[1]
    // "+2 more…" after the first of several places.
    ?.replace(/<small\b[\s\S]*/, "");
// A tile's field, not the label that names the field's id.
const tileOf = (block: string, name: string) =>
  new RegExp(`\\bid="[^"]*-section-${name}-value"[^>]*>([\\s\\S]*?)</div>`).exec(block)?.[1];

// The total from "Results 1 – 10 of 1981" (the last bold number of the pagination label), whatever the language.
function totalOf(html: string): number | null {
  const label = /paginationLabel[^>]*>([\s\S]*?)<\/span>/.exec(html)?.[1];
  const bold = label ? [...label.matchAll(/<b>([\d.,\s\u00a0]+)<\/b>/g)].at(-1)?.[1] : undefined;
  const total = bold ? Number(bold.replace(/[^\d]/g, "")) : Number.NaN;
  return Number.isFinite(total) && total >= 0 ? total : null;
}

// One search page: a classic results table (`tr.data-row`) or Career Site Builder tiles (`li.job-tile`). A site whose
// search is a script widget (it asks `/services/`, which robots.txt disallows) has no rows: its list is the feed.
export function parseSfSearch(html: string, host: string, company: string): SfPage {
  if (
    !/jobTitle-link|data-row|job-tile|paginationLabel|searchResults|\/platform\/js\/j2w\//.test(
      html,
    )
  )
    throw new FeedShapeError("successfactors");
  const blocks = html.split(/<tr\b[^>]*\bclass="data-row|<li\b[^>]*\bclass="job-tile/).slice(1);
  const seen = new Set<string>();
  const jobs = blocks.flatMap((block): RawJob[] => {
    const link = JOB_LINK.exec(block);
    if (!link) return [];
    const id = link[2]!;
    const url = httpsLink(`https://${host}${link[1]}`);
    const title = clean(link[3]!);
    if (!url || !title || seen.has(id)) return [];
    seen.add(id);
    // A tile's country field isn't read: it is the employer's own ("IT" for a job in Bucharest).
    const location = sfPlace(
      clean(spanOf(block, "jobLocation") ?? tileOf(block, "location") ?? ""),
    );
    const date = spanOf(block, "jobDate") ?? tileOf(block, "date");
    return [
      {
        externalId: id,
        company,
        title,
        location,
        remote: REMOTE_WORDS.test(location),
        employmentType: null,
        postedAt: date ? sfDate(clean(date)) : null,
        validThrough: null,
        url,
        text: "",
        listingOnly: true,
      },
    ];
  });
  return { jobs, total: totalOf(html) };
}

function field(block: string, tag: string): string | null {
  const match = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`).exec(block);
  if (!match) return null;
  const cdata = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(match[1]!);
  return decodeEntities(cdata ? cdata[1]! : match[1]!).trim();
}

export function sfCompanyName(xml: string): string | null {
  const head = /<channel>([\s\S]*?)<item>/.exec(xml)?.[1] ?? "";
  const name = field(head, "title")
    ?.replace(/\s*[-–|:]?\s*(?:careers?|jobs?|karriere|empleos?|emplois?|carreiras?)\s*$/i, "")
    .trim();
  return name || null;
}

export type SfPost = {
  title: string;
  location: string;
  text: string;
  url: string;
};

// The job feed: the post text of the jobs it carries, by job id. Its titles end with the place in brackets. Its end date
// isn't read: it is 30 days from the day of asking, so every job would look changed every day.
export function parseSfFeed(xml: string, host: string): Map<string, SfPost> {
  if (!/<rss[\s>]/.test(xml)) throw new FeedShapeError("successfactors");
  const posts = new Map<string, SfPost>();
  for (const block of xml.match(/<item>[\s\S]*?<\/item>/g) ?? []) {
    const id = field(block, "g:id") ?? field(block, "guid");
    const link = httpsLink(field(block, "link"));
    const place = field(block, "g:location") ?? "";
    const rawTitle = field(block, "title") ?? "";
    if (!id || !/^\d{4,20}$/.test(id) || !link || new URL(link).hostname !== host) continue;
    const suffix = place ? ` (${place})` : "";
    const title =
      suffix && rawTitle.endsWith(suffix) ? rawTitle.slice(0, -suffix.length) : rawTitle;
    const text = htmlToText(field(block, "description") ?? "");
    if (!title || !text) continue;
    posts.set(id, {
      title: title.trim(),
      location: sfPlace(place),
      text,
      url: link,
    });
  }
  return posts;
}

// The feed's jobs as a list, for a site whose search page has no rows. The feed carries no post date.
export function feedJobs(posts: Map<string, SfPost>, company: string): RawJob[] {
  return [...posts].map(([id, post]) => ({
    externalId: id,
    company,
    title: post.title,
    location: post.location,
    remote: REMOTE_WORDS.test(post.location),
    employmentType: null,
    postedAt: null,
    validThrough: null,
    url: post.url,
    text: post.text,
  }));
}

// A listed job with the feed's post: a whole job, which the store adds and rewrites.
export function withPost(job: RawJob, post: SfPost | undefined): RawJob {
  if (!post) return job;
  return {
    ...job,
    location: job.location || post.location,
    remote: job.remote || REMOTE_WORDS.test(post.location),
    text: post.text,
    listingOnly: false,
  };
}
