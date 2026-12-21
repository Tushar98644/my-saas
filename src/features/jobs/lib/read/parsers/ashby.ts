import { z } from "zod";
import { htmlToText } from "@/features/jobs/lib/posting/html";
import { toTime } from "@/features/jobs/lib/posting/posting";
import { payFromFields, type Pay } from "@/features/jobs/lib/facts/pay";
import {
  eachItem,
  FeedShapeError,
  httpsLink,
  joinLocation,
  nullishString,
  typeFrom,
  type RawJob,
} from "./shared";

const AshbyJob = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  location: nullishString,
  secondaryLocations: z.array(z.object({ location: nullishString })).nullish(),
  isRemote: z.boolean().nullish(),
  isListed: z.boolean().nullish(),
  workplaceType: nullishString,
  employmentType: nullishString,
  publishedAt: nullishString,
  jobUrl: nullishString,
  descriptionHtml: nullishString,
  descriptionPlain: nullishString,
  shouldDisplayCompensationOnJobPostings: z.boolean().nullish(),
  compensation: z
    .object({
      summaryComponents: z
        .array(
          z.object({
            compensationType: nullishString,
            interval: nullishString,
            currencyCode: nullishString,
            minValue: z.number().nullish(),
            maxValue: z.number().nullish(),
          }),
        )
        .nullish(),
    })
    .nullish(),
});

// The board's salary summary (?includeCompensation=true), when the company shows it on its postings.
function ashbyPay(job: z.infer<typeof AshbyJob>): Pay | undefined {
  if (job.shouldDisplayCompensationOnJobPostings === false) return undefined;
  const salary = job.compensation?.summaryComponents?.find(
    (part) => part.compensationType === "Salary",
  );
  if (!salary) return undefined;
  return (
    payFromFields({
      min: salary.minValue,
      max: salary.maxValue,
      currency: salary.currencyCode,
      period: salary.interval,
    }) ?? undefined
  );
}

export function parseAshby(json: unknown, company: string): RawJob[] {
  const board = z.object({ jobs: z.array(z.unknown()) }).safeParse(json);
  if (!board.success) throw new FeedShapeError("ashby");
  return eachItem(board.data.jobs, AshbyJob).flatMap((job) => {
    const url = httpsLink(job.jobUrl);
    if (!url || job.isListed === false) return [];
    const workplace = job.workplaceType?.toLowerCase();
    const remote = job.isRemote === true || workplace === "remote";
    return [
      {
        externalId: job.id.toLowerCase(),
        company,
        title: job.title.trim(),
        location: joinLocation([
          remote ? "Remote" : workplace === "hybrid" ? "Hybrid" : null,
          job.location,
          ...(job.secondaryLocations ?? []).slice(0, 2).map((entry) => entry.location),
        ]),
        remote,
        employmentType: typeFrom(job.employmentType),
        postedAt: toTime(job.publishedAt),
        validThrough: null,
        url,
        text: htmlToText(job.descriptionHtml ?? "") || (job.descriptionPlain ?? "").trim(),
        pay: ashbyPay(job),
      },
    ];
  });
}
