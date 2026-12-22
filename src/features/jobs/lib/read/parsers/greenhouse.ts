import { z } from "zod";
import { decodeEntities, htmlToText } from "@/features/jobs/lib/posting/html";
import { toTime } from "@/features/jobs/lib/posting/posting";
import { workplaceLabel } from "@/features/jobs/lib/facts/workplace";
import {
  eachItem,
  FeedShapeError,
  httpsLink,
  nullishString,
  placed,
  typeFrom,
  type RawJob,
} from "./shared";

const GreenhouseJob = z.object({
  id: z.union([z.number(), z.string()]),
  title: z.string().min(1),
  absolute_url: nullishString,
  location: z.object({ name: nullishString }).nullish(),
  content: nullishString,
  first_published: nullishString,
  updated_at: nullishString,
  application_deadline: nullishString,
  metadata: z
    .array(z.object({ name: nullishString, value: z.unknown() }))
    .nullish()
    .catch(null),
});

// "Employment Type: Full-time", "Schedule (FT, PT): Part-Time".
const TYPE_FIELD =
  /(?:employment|time|job|position|contract|employee) type|(?:full|part)[- ]?time|schedule|commitment/i;
// A company's own field: "Workplace Type: Hybrid", "Work Arrangement: [On-site]".
const WORKPLACE_FIELD =
  /remote|workplace|work (?:arrangement|mode|type|location type)|job location type/i;
// "Remote: true", "Remote position: Yes"; not "Open to remote: true", nor "false", which may still be hybrid.
const YES_REMOTE = /^(?:is )?remote(?: (?:position|job|role|work))?\??: (?:true|yes)$/i;
const workplaceField = ({ name, value }: { name?: string | null; value?: unknown }) =>
  YES_REMOTE.test(`${name}: ${value}`) ? "Remote" : String(value);

export function parseGreenhouse(json: unknown, company: string): RawJob[] {
  const board = z.object({ jobs: z.array(z.unknown()) }).safeParse(json);
  if (!board.success) throw new FeedShapeError("greenhouse");
  return eachItem(board.data.jobs, GreenhouseJob).flatMap((job) => {
    const url = httpsLink(job.absolute_url);
    if (!url) return [];
    const fields = (job.metadata ?? []).filter(({ name }) => WORKPLACE_FIELD.test(name ?? ""));
    return [
      {
        externalId: String(job.id),
        company,
        title: job.title.trim(),
        ...placed(fields.map(workplaceField).find(workplaceLabel), [job.location?.name]),
        employmentType:
          (job.metadata ?? [])
            .filter(({ name }) => TYPE_FIELD.test(name ?? ""))
            .map(({ value }) => typeFrom(String(value)))
            .find(Boolean) ?? null,
        postedAt: toTime(job.first_published) ?? toTime(job.updated_at),
        validThrough: toTime(job.application_deadline),
        url,
        // The content arrives HTML-escaped once more: "&lt;p&gt;".
        text: htmlToText(decodeEntities(job.content ?? "")),
      },
    ];
  });
}
