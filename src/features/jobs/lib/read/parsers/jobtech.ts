import { z } from "zod";
import { htmlToText } from "@/features/jobs/lib/posting/html";
import { toTime } from "@/features/jobs/lib/posting/posting";
import { ssykKind } from "./official-kinds";
import { eachItem, FeedShapeError, httpsLink, nullishString, placed, type RawJob } from "./shared";
import type { EmploymentType } from "@/features/jobs/lib/types";

// Ads are CC0, so the text may be shown; contact names, emails and phones are never read.

const Concept = z.object({ label: nullishString }).nullish();
const Ad = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  headline: z.string().trim().min(1),
  webpage_url: z.string(),
  application_deadline: nullishString,
  publication_date: nullishString,
  removed: z.boolean().nullish(),
  description: z.object({ text: nullishString, text_formatted: nullishString }).nullish(),
  employer: z.object({ name: nullishString, workplace: nullishString }).nullish(),
  working_hours_type: Concept,
  employment_type: Concept,
  workplace_model: Concept,
  occupation_group: z.object({ legacy_ams_taxonomy_id: nullishString }).nullish(),
  workplace_address: z
    .object({ municipality: nullishString, region: nullishString, country: nullishString })
    .nullish(),
});
type Ad = z.infer<typeof Ad>;

function typeOf(ad: Ad): EmploymentType | null {
  const hours = (ad.working_hours_type?.label ?? "").toLowerCase();
  const kind = (ad.employment_type?.label ?? "").toLowerCase();
  if (/sommarjobb|feriejobb/.test(kind)) return "temporary";
  if (/behov/.test(kind)) return "temporary";
  if (hours.startsWith("deltid")) return "part_time";
  if (hours.startsWith("heltid")) return "full_time";
  return null;
}

// Swedish local time without an offset: read as UTC, it is at most two hours off.
const swedishTime = (value: string | null | undefined) =>
  value ? toTime(/(Z|[+-]\d\d:?\d\d)$/.test(value) ? value : `${value}Z`) : null;

export function parseJobtech(data: unknown): RawJob[] {
  const list = Array.isArray(data) ? data : (data as { hits?: unknown } | null)?.hits;
  if (!Array.isArray(list)) throw new FeedShapeError("jobtech");
  return eachItem(list, Ad).flatMap((ad): RawJob[] => {
    const url = httpsLink(ad.webpage_url);
    const company = (ad.employer?.name ?? ad.employer?.workplace ?? "").trim();
    if (ad.removed || !url || !company) return [];
    const address = ad.workplace_address;
    const kind = ssykKind(ad.occupation_group?.legacy_ams_taxonomy_id);
    const text = ad.description?.text ?? htmlToText(ad.description?.text_formatted ?? "");
    return [
      {
        externalId: ad.id,
        company,
        title: ad.headline,
        ...placed(ad.workplace_model?.label, [
          address?.municipality,
          address?.region,
          address?.country ?? "Sverige",
        ]),
        employmentType: typeOf(ad),
        ...(kind ? { work: { kind } } : {}),
        postedAt: swedishTime(ad.publication_date),
        validThrough: swedishTime(ad.application_deadline),
        url,
        text: text.trim(),
      },
    ];
  });
}
