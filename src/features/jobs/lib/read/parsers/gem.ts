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

const Place = z.object({ name: nullishString }).nullish();

const GemJob = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  absolute_url: nullishString,
  location: Place,
  location_type: nullishString,
  offices: z.array(z.object({ location: Place })).nullish(),
  employment_type: nullishString,
  first_published_at: nullishString,
  created_at: nullishString,
  content: nullishString,
  content_plain: nullishString,
});

export function parseGem(json: unknown, company: string): RawJob[] {
  const board = z.array(z.unknown()).safeParse(json);
  if (!board.success) throw new FeedShapeError("gem");
  return eachItem(board.data, GemJob).flatMap((job) => {
    const url = httpsLink(job.absolute_url);
    if (!url) return [];
    const places = [
      job.location?.name,
      ...(job.offices ?? []).map((office) => office.location?.name),
    ].filter((place): place is string => Boolean(place?.trim()));
    return [
      {
        externalId: job.id,
        company,
        title: job.title.trim(),
        ...placed(job.location_type, [...new Set(places)].slice(0, 3)),
        employmentType: typeFrom(job.employment_type),
        postedAt: toTime(job.first_published_at) ?? toTime(job.created_at),
        validThrough: null,
        url,
        text: htmlToText(job.content ?? "") || (job.content_plain ?? "").trim(),
      },
    ];
  });
}
