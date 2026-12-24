import { z } from "zod";
import { htmlToText } from "@/features/jobs/lib/posting/html";
import { payFromFields } from "@/features/jobs/lib/facts/pay";
import {
  eachItem,
  FeedShapeError,
  joinLocation,
  nullishString,
  REMOTE_WORDS,
  type RawJob,
} from "./shared";

// The public Career Page API sets no security, unlike the core API, and gives no date.

export const manatalListUrl = (slug: string) =>
  `https://api.careers-page.com/open/v1/career-pages/${encodeURIComponent(slug)}/job-posts?size=250`;

export const manatalJobUrl = (slug: string, id: string) =>
  `https://${slug}.careers-page.com/jobs/${id}`;

const amount = z.union([z.string(), z.number()]).nullish();

const ManatalJob = z.object({
  id: z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i),
  status: nullishString,
  visibility: nullishString,
  is_hide_salary: z.boolean().nullish(),
  payment_frequency: nullishString,
  currency: nullishString,
  minimum_salary: amount,
  maximum_salary: amount,
  location: z
    .object({ country: nullishString, city: nullishString, state: nullishString })
    .nullish(),
  translations: z.array(
    z.object({ language_code: nullishString, name: nullishString, description: nullishString }),
  ),
});

const Page = z.object({ items: z.array(z.unknown()) });

export function parseManatal(json: unknown, company: string, slug: string): RawJob[] {
  const page = Page.safeParse(json);
  if (!page.success) throw new FeedShapeError("manatal");
  return eachItem(page.data.items, ManatalJob).flatMap((job): RawJob[] => {
    if (job.status && job.status !== "published") return [];
    if (job.visibility && job.visibility !== "public") return [];
    const text =
      job.translations.find(
        (t) => t.language_code?.toLowerCase().startsWith("en") && t.name?.trim(),
      ) ?? job.translations.find((t) => t.name?.trim());
    const title = text?.name?.trim();
    if (!title) return [];
    const place = [job.location?.city, job.location?.state, job.location?.country]
      .map((part) => part?.trim())
      .filter((part, index, all): part is string => Boolean(part) && all.indexOf(part) === index)
      .join(", ");
    const remote = REMOTE_WORDS.test(place) || REMOTE_WORDS.test(title);
    return [
      {
        externalId: job.id.toLowerCase(),
        company,
        title,
        location: joinLocation([remote && !REMOTE_WORDS.test(place) ? "Remote" : null, place]),
        remote,
        employmentType: null,
        postedAt: null,
        validThrough: null,
        url: manatalJobUrl(slug, job.id.toLowerCase()),
        text: htmlToText(text?.description ?? ""),
        pay: job.is_hide_salary
          ? undefined
          : (payFromFields({
              min: job.minimum_salary,
              max: job.maximum_salary,
              currency: job.currency,
              period: job.payment_frequency,
            }) ?? undefined),
      },
    ];
  });
}
