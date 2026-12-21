import { z } from "zod";
import { htmlToText } from "@/features/jobs/lib/posting/html";
import { toTime } from "@/features/jobs/lib/posting/posting";
import { payFromFields } from "@/features/jobs/lib/facts/pay";
import type { EmploymentType } from "@/features/jobs/lib/types";
import { withoutPeople } from "./contacts";
import {
  eachItem,
  FeedShapeError,
  httpsLink,
  joinLocation,
  nullishString,
  type RawJob,
} from "./shared";

// Teaching Vacancies (Department for Education, England): every open school job as schema.org JobPosting, 100 a page,
// no key. Open Government Licence v3.0 (docs/job-sources.md, 2026-12-20).

export const teachingVacanciesUrl = (page: number) =>
  new URL(`https://teaching-vacancies.service.gov.uk/api/v1/jobs.json?page=${page}`);

const Vacancy = z.object({
  title: z.string().trim().min(1),
  url: z.string(),
  description: nullishString,
  datePosted: nullishString,
  validThrough: nullishString,
  employmentType: z.array(z.string()).nullish(),
  jobBenefits: nullishString,
  baseSalary: z
    .object({
      currency: nullishString,
      value: z.object({ value: nullishString, unitText: nullishString }).nullish(),
    })
    .nullish(),
  jobLocation: z
    .object({
      address: z.object({ addressLocality: nullishString, addressRegion: nullishString }).nullish(),
    })
    .nullish(),
  hiringOrganization: z.object({ name: nullishString }).nullish(),
});

function typeOf(kinds: readonly string[]): EmploymentType | null {
  if (kinds.includes("TEMPORARY")) return "temporary";
  if (kinds.includes("FULL_TIME")) return "full_time";
  if (kinds.includes("PART_TIME")) return "part_time";
  return null;
}

// "£31,290.00 - £32,655.00 Annually (FTE)": its two figures, or one figure alone.
function payOf(text: string, unit: string | null | undefined) {
  const line = text.split(/[\r\n]/)[0] ?? "";
  const figures = [...line.matchAll(/£\s?(\d[\d,]*(?:\.\d+)?)/g)].map((match) =>
    Number(match[1]!.replaceAll(",", "")),
  );
  if (figures.length !== 2 || !/^year$/i.test(unit ?? "") || !/annual|year|FTE/i.test(line))
    return undefined;
  return (
    payFromFields({ min: figures[0], max: figures[1], currency: "GBP", period: "year" }) ??
    undefined
  );
}

export function parseTeachingVacancies(data: unknown): { jobs: RawJob[]; pages: number } {
  const page = data as { data?: unknown; meta?: { totalPages?: unknown } } | null;
  const pages = Number(page?.meta?.totalPages);
  if (!Array.isArray(page?.data) || !Number.isInteger(pages))
    throw new FeedShapeError("teachingvacancies");
  const jobs = eachItem(page.data, Vacancy).flatMap((job): RawJob[] => {
    const url = httpsLink(job.url);
    const externalId = url ? new URL(url).pathname.split("/").filter(Boolean).pop() : null;
    const company = job.hiringOrganization?.name?.trim();
    if (!url || !externalId || !company) return [];
    const address = job.jobLocation?.address;
    const salary = job.baseSalary?.value;
    const payText = (salary?.value ?? "").replace(/\s+/g, " ").trim();
    const pay = payOf(salary?.value ?? "", salary?.unitText);
    const text = [
      htmlToText(job.description ?? ""),
      payText ? `Pay: ${payText}` : "",
      job.jobBenefits ? `Benefits: ${htmlToText(job.jobBenefits)}` : "",
    ];
    return [
      {
        externalId,
        company,
        title: job.title,
        location: joinLocation([
          address?.addressLocality,
          address?.addressRegion,
          "United Kingdom",
        ]),
        remote: false,
        employmentType: typeOf(job.employmentType ?? []),
        postedAt: toTime(job.datePosted),
        validThrough: toTime(job.validThrough),
        url,
        text: withoutPeople(text.filter(Boolean).join("\n\n")),
        ...(pay ? { pay } : {}),
      },
    ];
  });
  return { jobs, pages };
}
