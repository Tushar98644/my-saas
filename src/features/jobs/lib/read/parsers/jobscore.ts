import { z } from "zod";
import { htmlToText } from "@/features/jobs/lib/posting/html";
import { toTime } from "@/features/jobs/lib/posting/posting";
import {
  eachItem,
  FeedShapeError,
  httpsLink,
  joinLocation,
  levelFrom,
  nullishString,
  REMOTE_WORDS,
  typeFrom,
  placeWithCountry,
  type RawJob,
} from "./shared";

// A JobScore careers site's job feed, `careers.jobscore.com/jobs/{company}/feed.json`: JobScore's "Job Feed API",
// which it tells customers to build their careers pages on (docs/job-sources.md). robots.txt disallows only
// `/apply_flow/`. Every published job with its whole post, place and opened date.

export const jobscoreFeedUrl = (company: string) =>
  `https://careers.jobscore.com/jobs/${encodeURIComponent(company)}/feed.json`;

const JobscoreJob = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  title: z.string().min(1),
  detail_url: nullishString,
  location: nullishString,
  city: nullishString,
  state: nullishString,
  country: nullishString,
  experience_level: nullishString,
  opened_date: nullishString,
  created_on: nullishString,
  description: nullishString,
  job_type: nullishString,
  // "No | Must be able to work onsite all of the time", "Yes | …", "Hybrid | …".
  remote: nullishString,
});

const Feed = z.object({ company_name: nullishString, jobs: z.array(z.unknown()) });

export function jobscoreCompanyName(json: unknown): string | null {
  const parsed = Feed.safeParse(json);
  return parsed.success ? parsed.data.company_name?.trim() || null : null;
}

export function parseJobscore(json: unknown, company: string): RawJob[] {
  const feed = Feed.safeParse(json);
  if (!feed.success) throw new FeedShapeError("jobscore");
  return eachItem(feed.data.jobs, JobscoreJob).flatMap((job): RawJob[] => {
    const link = httpsLink(job.detail_url);
    if (!link) return [];
    const url = new URL(link);
    if (url.hostname !== "careers.jobscore.com") return [];
    // The feed's own tracking (?ref=rss&sid=68) stays off the link.
    url.search = "";
    const workplace = (job.remote ?? "").split("|")[0]!.trim().toLowerCase();
    const where =
      job.location?.trim() || [job.city?.trim(), job.state?.trim()].filter(Boolean).join(", ");
    const remote = workplace === "yes" || REMOTE_WORDS.test(where);
    return [
      {
        externalId: job.id,
        company,
        title: job.title.trim(),
        location: joinLocation([
          remote && !REMOTE_WORDS.test(where) ? "Remote" : workplace === "hybrid" ? "Hybrid" : null,
          placeWithCountry(where, job.country),
        ]),
        remote,
        employmentType: typeFrom(job.job_type),
        seniority: levelFrom(job.experience_level),
        postedAt: toTime(job.opened_date ?? job.created_on),
        validThrough: null,
        url: url.toString(),
        text: htmlToText(job.description ?? ""),
      },
    ];
  });
}
