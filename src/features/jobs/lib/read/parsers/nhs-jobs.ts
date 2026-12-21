import { decodeEntities } from "@/features/jobs/lib/posting/html";
import { toTime } from "@/features/jobs/lib/posting/posting";
import { payFromFields, type Pay } from "@/features/jobs/lib/facts/pay";
import type { EmploymentType } from "@/features/jobs/lib/types";
import { withoutPeople } from "./contacts";
import { FeedShapeError, httpsLink, joinLocation, type RawJob } from "./shared";

// NHS Jobs (NHS Business Services Authority, England and Wales): every live advert as XML, at most 100 a page, no key.
// The feed's spec ("NHS Jobs Self-Serve Job Adverts API", v1.07) offers it to "website developers wishing to embed
// results within their own pages or make use of the data in some other way"; NHSBSA content is under the Open
// Government Licence v3.0, credited on the terms page. The description is the advert's opening lines only
// (docs/job-sources.md, 2026-12-21).

export const NHS_JOBS_PAGE = 100;

export const nhsJobsUrl = (page: number) =>
  new URL(
    `https://www.jobs.nhs.uk/api/v1/search_xml?limit=${NHS_JOBS_PAGE}&page=${page}&sort=publicationDateAsc`,
  );

function field(block: string, tag: string): string {
  const raw = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`).exec(block)?.[1] ?? "";
  const cdata = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(raw);
  return (cdata ? cdata[1]! : decodeEntities(raw)).replace(/\s+/g, " ").trim();
}

// Contract types; how many hours a week is not in the feed.
const TYPES: Record<string, EmploymentType> = {
  permanent: "full_time",
  "fixed-term": "temporary",
  secondment: "temporary",
  bank: "temporary",
  locum: "contract",
  apprenticeship: "internship",
  training: "internship",
};

// "£25,760.00 to £27,476.00" a year, "£14.50 to £16.50" an hour, "£25564.50", "Negotiable".
export function nhsPay(salary: string): Pay | null {
  const figures = [...salary.matchAll(/£\s?(\d[\d,]*(?:\.\d+)?)/g)].map((match) =>
    Number(match[1]!.replaceAll(",", "")),
  );
  if (figures.length < 1 || figures.length > 2) return null;
  const min = figures[0]!;
  const max = figures[1] ?? min;
  const period = max <= 200 ? "hour" : min >= 8_000 ? "year" : null;
  return period ? payFromFields({ min, max, currency: "GBP", period }) : null;
}

// "Newcastle Upon Tyne, NE27 0QJ": the town, without the postcode.
const townOf = (location: string) =>
  location.replace(/,\s*[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i, "");

export function parseNhsJobs(xml: string): { jobs: RawJob[]; pages: number } {
  const pages = Number(/<totalPages>(\d+)<\/totalPages>/.exec(xml)?.[1]);
  if (!xml.includes("<nhsJobs") || !Number.isInteger(pages)) throw new FeedShapeError("nhsjobs");
  const blocks = xml.match(/<vacancyDetails>[\s\S]*?<\/vacancyDetails>/g) ?? [];
  const jobs = blocks.flatMap((block): RawJob[] => {
    const id = field(block, "id");
    const title = field(block, "title");
    const company = field(block, "employer");
    const url = httpsLink(field(block, "url"));
    if (!/^\d+$/.test(id) || !title || !company || !url) return [];
    const towns = [...block.matchAll(/<location>([\s\S]*?)<\/location>/g)].map((match) =>
      townOf(decodeEntities(match[1]!).trim()),
    );
    const salary = field(block, "salary");
    const pay = nhsPay(salary);
    const kind = field(block, "type");
    const text = [
      withoutPeople(field(block, "description")),
      /\d/.test(salary) ? `Pay: ${salary}` : "",
      kind ? `Contract: ${kind}` : "",
    ];
    return [
      {
        externalId: id,
        company,
        title,
        location: joinLocation([...towns.slice(0, 2), "United Kingdom"]),
        remote: false,
        employmentType: TYPES[kind.toLowerCase()] ?? null,
        // UK time without an offset; reading it as UTC is at most an hour off.
        postedAt: toTime(field(block, "postDate").replace(/(\.\d{3})\d*$/, "$1") + "Z"),
        validThrough: toTime(field(block, "closeDate") + "T23:59:59Z"),
        url,
        text: text.filter(Boolean).join("\n\n"),
        ...(pay ? { pay } : {}),
      },
    ];
  });
  return { jobs, pages };
}
