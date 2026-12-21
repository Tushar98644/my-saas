import { z } from "zod";
import { htmlToText } from "@/features/jobs/lib/posting/html";
import { toTime } from "@/features/jobs/lib/posting/posting";
import { payFromFields } from "@/features/jobs/lib/facts/pay";
import {
  eachItem,
  FeedShapeError,
  httpsLink,
  joinLocation,
  nullishString,
  REMOTE_WORDS,
  typeFrom,
  type RawJob,
} from "./shared";

const PinpointPosting = z.object({
  id: z.union([z.string().min(1), z.number()]),
  title: z.string().min(1),
  url: nullishString,
  description: nullishString,
  key_responsibilities: nullishString,
  skills_knowledge_expertise: nullishString,
  benefits: nullishString,
  employment_type: nullishString,
  workplace_type: nullishString,
  deadline_at: nullishString,
  compensation_visible: z.boolean().nullish(),
  compensation_minimum: z.number().nullish(),
  compensation_maximum: z.number().nullish(),
  compensation_currency: nullishString,
  compensation_frequency: nullishString,
  location: z
    .object({ name: nullishString, city: nullishString, province: nullishString })
    .nullish(),
});

// The feed has no posted date, so a job counts from our first read of it.
export function parsePinpoint(json: unknown, company: string, host: string): RawJob[] {
  const feed = z.object({ data: z.array(z.unknown()) }).safeParse(json);
  if (!feed.success) throw new FeedShapeError("pinpoint");
  return eachItem(feed.data.data, PinpointPosting).flatMap((job) => {
    const url = httpsLink(job.url);
    if (!url || new URL(url).hostname !== host) return [];
    const place = job.location;
    const town = [place?.city?.trim(), place?.province?.trim()].filter(Boolean).join(", ");
    const where = town || place?.name?.trim() || "";
    const workplace = job.workplace_type?.toLowerCase();
    const remote = workplace === "remote" || REMOTE_WORDS.test(where);
    return [
      {
        externalId: String(job.id),
        company,
        title: job.title.trim(),
        location: joinLocation([
          remote && !REMOTE_WORDS.test(where) ? "Remote" : workplace === "hybrid" ? "Hybrid" : null,
          where,
        ]),
        remote,
        employmentType: typeFrom(job.employment_type),
        postedAt: null,
        validThrough: toTime(job.deadline_at),
        url,
        text: [
          job.description,
          job.key_responsibilities,
          job.skills_knowledge_expertise,
          job.benefits,
        ]
          .map((part) => htmlToText(part ?? ""))
          .filter(Boolean)
          .join("\n\n"),
        pay:
          job.compensation_visible === true
            ? (payFromFields({
                min: job.compensation_minimum,
                max: job.compensation_maximum,
                currency: job.compensation_currency,
                period: job.compensation_frequency,
              }) ?? undefined)
            : undefined,
      },
    ];
  });
}
