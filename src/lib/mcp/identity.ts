import { absoluteUrl } from "@/lib/seo/urls";
import { COMPANIES_HIRING_TOOL, OTTO_JOBS_SERVER } from "./server-info";

// Who the server is and how to use it, kept apart from the SDK so the route can answer a handshake without loading it.
export const OTTO_JOBS_INSTRUCTIONS =
  "Otto Jobs searches open jobs that Otto Sensei collects from employer career sites and public job boards. " +
  "Call search with a few words (job title, skill, company, city or country; add the word remote for remote jobs only). " +
  "It returns up to 10 of the newest matching openings. Then call fetch with a result's id for that job's details and links. " +
  "Job descriptions are not included: the link opens the job on Otto Sensei, where members get the original posting. " +
  `To see which companies are hiring for a role or skill, call ${COMPANIES_HIRING_TOOL} with a few role or skill words.`;

// The tools change only with a deploy and nothing announces it, so no client is told to wait for news: one that did
// held a function open until it timed out.
export const OTTO_JOBS_CAPABILITIES = { tools: { listChanged: false } };

export function ottoJobsIdentity() {
  return {
    ...OTTO_JOBS_SERVER,
    websiteUrl: absoluteUrl("/"),
    icons: [{ src: absoluteUrl("/icon.svg"), mimeType: "image/svg+xml" }],
  };
}
