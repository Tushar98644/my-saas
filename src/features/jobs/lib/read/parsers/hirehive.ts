import { z } from "zod";
import { htmlToText } from "@/features/jobs/lib/posting/html";
import { toTime } from "@/features/jobs/lib/posting/posting";
import { payFromFields, type Pay } from "@/features/jobs/lib/facts/pay";
import type { Seniority } from "@/features/jobs/lib/types";
import {
  eachItem,
  FeedShapeError,
  httpsLink,
  joinLocation,
  nullishString,
  placeWithCountry,
  REMOTE_WORDS,
  typeFrom,
  type RawJob,
} from "./shared";

// A HireHive careers site's jobs, `{company}.hirehive.com/api/v2/jobs`: HireHive's documented public Jobs API
// (docs.hirehive.com, no key), which its customers build their own careers pages on; the tenant's robots.txt allows
// all. Newest first, 100 a page, each with its whole post, place, type, level, pay and published date.

export const hirehiveListUrl = (company: string) =>
  `https://${company}.hirehive.com/api/v2/jobs?page_size=100`;

const Named = z.object({ type: nullishString, name: nullishString }).nullish();

const HirehiveJob = z.object({
  // "job_QxZUlo" on live sites (a number in the docs).
  id: z.union([z.string().regex(/^[A-Za-z0-9_-]{1,64}$/), z.number().int().positive()]),
  title: z.string().min(1),
  location: nullishString,
  state_code: nullishString,
  country: z.object({ name: nullishString, code: nullishString }).nullish(),
  description: z.object({ html: nullishString, text: nullishString }).nullish(),
  type: Named,
  experience: Named,
  published_date: nullishString,
  created_date: nullishString,
  hosted_url: nullishString,
  compensation_tiers: z
    .array(
      z.object({
        interval: nullishString,
        currency_code: nullishString,
        min_value: z.number().nullish(),
        max_value: z.number().nullish(),
      }),
    )
    .nullish(),
});

const Page = z.object({ items: z.array(z.unknown()) });

// "EntryLevel" on live sites, "entry_level" in the docs.
const LEVELS: Record<string, Seniority> = {
  intern: "intern",
  entrylevel: "junior",
  midlevel: "mid",
  senior: "senior",
};

// The first tier with both ends, as HireHive's own fields give it.
function hirehivePay(job: z.infer<typeof HirehiveJob>): Pay | undefined {
  for (const tier of job.compensation_tiers ?? []) {
    const pay = payFromFields({
      min: tier.min_value,
      max: tier.max_value,
      currency: tier.currency_code,
      period: tier.interval,
    });
    if (pay) return pay;
  }
  return undefined;
}

export function parseHirehive(json: unknown, company: string, host: string): RawJob[] {
  const page = Page.safeParse(json);
  if (!page.success) throw new FeedShapeError("hirehive");
  return eachItem(page.data.items, HirehiveJob).flatMap((job): RawJob[] => {
    const link = httpsLink(job.hosted_url);
    if (!link) return [];
    const url = new URL(link);
    // The post's page on the employer's own HireHive site, never a link elsewhere.
    if (url.hostname !== host) return [];
    url.search = "";
    url.protocol = "https:";
    const where = [job.location?.trim(), job.state_code?.trim()].filter(Boolean).join(", ");
    const remote = REMOTE_WORDS.test(where);
    return [
      {
        externalId: String(job.id),
        company,
        title: job.title.trim(),
        location: joinLocation([
          remote && !REMOTE_WORDS.test(where) ? "Remote" : null,
          placeWithCountry(where, job.country?.code),
        ]),
        remote,
        employmentType: typeFrom(job.type?.type ?? job.type?.name),
        seniority:
          LEVELS[(job.experience?.type ?? "").toLowerCase().replace(/[\s_-]+/g, "")] ?? null,
        postedAt: toTime(job.published_date ?? job.created_date),
        validThrough: null,
        url: url.toString(),
        text: job.description?.html
          ? htmlToText(job.description.html)
          : (job.description?.text ?? "").trim(),
        pay: hirehivePay(job),
      },
    ];
  });
}
