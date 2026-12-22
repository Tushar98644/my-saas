import { z } from "zod";
import { htmlToText } from "@/features/jobs/lib/posting/html";
import { toTime } from "@/features/jobs/lib/posting/posting";
import {
  eachItem,
  FeedShapeError,
  httpsLink,
  nullishString,
  placed,
  typeFrom,
  type RawJob,
} from "./shared";
import type { PhenomSite } from "../careers";

// An employer's Phenom career site on its own host (`careers.roche.com/global/en`). robots.txt allows the search page
// (`/{site}/search-results`, disallowing only apply, chat and tracking paths), which carries its first jobs in the page
// itself (`phApp.ddo`, the data the page is drawn from): 10 a page with title, place, date and a short summary, and the
// count of every job by country. The post is the job's own page, read live (docs/job-sources.md).

export const PHENOM_PAGE_SIZE = 10;

export const phenomSearchUrl = (site: PhenomSite, from = 0) =>
  `${site.base}/search-results?from=${from}&s=1`;

// The object after `phApp.ddo = ` in the page, read to its closing brace (strings may hold braces).
export function phenomData(html: string): unknown {
  const start = html.indexOf("{", html.indexOf("phApp.ddo = "));
  if (html.indexOf("phApp.ddo = ") < 0 || start < 0) throw new FeedShapeError("phenom");
  let depth = 0;
  let inString = false;
  for (let i = start; i < html.length; i++) {
    const char = html[i];
    if (inString) {
      if (char === "\\") i++;
      else if (char === '"') inString = false;
    } else if (char === '"') inString = true;
    else if (char === "{") depth++;
    else if (char === "}" && --depth === 0) {
      try {
        return JSON.parse(html.slice(start, i + 1)) as unknown;
      } catch {
        throw new FeedShapeError("phenom");
      }
    }
  }
  throw new FeedShapeError("phenom");
}

const Job = z.object({
  jobId: z.string().trim().min(1).max(80),
  jobSeqNo: nullishString,
  title: z.string().trim().min(1),
  location: nullishString,
  cityStateCountry: nullishString,
  multi_location: z.array(z.string()).nullish(),
  type: nullishString,
  remoteType: nullishString,
  postedDate: nullishString,
  dateCreated: nullishString,
  descriptionTeaser: nullishString,
});

const Search = z.object({
  eagerLoadRefineSearch: z.object({
    totalHits: z.number().int().nonnegative(),
    data: z.object({
      jobs: z.array(z.unknown()),
      aggregations: z
        .array(z.object({ field: z.string(), value: z.record(z.string(), z.number()) }))
        .nullish(),
    }),
  }),
});

export type PhenomPage = { jobs: RawJob[]; total: number; countries: Record<string, number> };

// "2026-08-25T00:00:00.000+0000": the offset without its colon, which Date.parse doesn't read everywhere.
const phenomTime = (value: string | null | undefined) =>
  toTime(value?.replace(/([+-]\d{2})(\d{2})$/, "$1:$2"));

const slug = (title: string) =>
  title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100) || "job";

export const phenomJobUrl = (site: PhenomSite, jobId: string, title: string) =>
  `${site.base}/job/${encodeURIComponent(jobId)}/${slug(title)}`;

export function parsePhenomSearch(html: string, site: PhenomSite, company: string): PhenomPage {
  const parsed = Search.safeParse(phenomData(html));
  if (!parsed.success) throw new FeedShapeError("phenom");
  const { totalHits, data } = parsed.data.eagerLoadRefineSearch;
  const seen = new Set<string>();
  const jobs = eachItem(data.jobs, Job).flatMap((job): RawJob[] => {
    // The page's own canonical link names the job by its sequence number; the job id opens it too.
    const url = httpsLink(phenomJobUrl(site, job.jobSeqNo || job.jobId, job.title));
    if (!url || seen.has(job.jobId)) return [];
    seen.add(job.jobId);
    const places = job.multi_location?.length
      ? job.multi_location
      : [job.location ?? job.cityStateCountry];
    return [
      {
        externalId: job.jobId,
        company,
        title: job.title,
        ...placed(job.remoteType, places),
        employmentType: typeFrom(job.type),
        postedAt: phenomTime(job.postedDate) ?? phenomTime(job.dateCreated),
        validThrough: null,
        url,
        text: htmlToText(job.descriptionTeaser ?? ""),
        excerpt: true,
      },
    ];
  });
  const countries = data.aggregations?.find((facet) => facet.field === "country")?.value ?? {};
  return { jobs, total: totalHits, countries };
}
