import { z } from "zod";
import { descriptionText } from "@/features/jobs/lib/posting/jsonld";
import { toTime } from "@/features/jobs/lib/posting/posting";
import { payFromFields } from "@/features/jobs/lib/facts/pay";
import {
  eachItem,
  epochSeconds,
  FeedShapeError,
  httpsLink,
  joinLocation,
  nullishString,
  type RawJob,
} from "./shared";

const RemoteOkJob = z.object({
  id: z.union([z.string(), z.number()]),
  epoch: z.number().nullish(),
  date: nullishString,
  company: z.string().min(1),
  position: z.string().min(1),
  description: nullishString,
  location: nullishString,
  url: nullishString,
  // Yearly US dollars; 0 for none.
  salary_min: z.union([z.number(), z.string()]).nullish(),
  salary_max: z.union([z.number(), z.string()]).nullish(),
});

// The first item of remoteok.com/api is its legal notice, not a job.
export function parseRemoteOk(json: unknown): RawJob[] {
  if (!Array.isArray(json)) throw new FeedShapeError("remoteok");
  return eachItem(json, RemoteOkJob).flatMap((job) => {
    // Its terms ask for a followed link back to the job's own Remote OK page.
    const url = httpsLink(job.url);
    if (!url) return [];
    return [
      {
        externalId: String(job.id),
        company: job.company.trim(),
        title: job.position.trim(),
        location: joinLocation(["Remote", job.location]),
        remote: true,
        employmentType: null,
        postedAt: epochSeconds(job.epoch) ?? toTime(job.date),
        validThrough: null,
        url,
        text: descriptionText(job.description ?? ""),
        pay:
          payFromFields({
            min: job.salary_min,
            max: job.salary_max,
            currency: "USD",
            period: "year",
          }) ?? undefined,
      },
    ];
  });
}
