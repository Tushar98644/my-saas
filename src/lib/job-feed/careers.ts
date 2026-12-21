import { phenomSite } from "./parsers/phenom";
import { SF_HOST } from "./parsers/successfactors";
import { workdayBoard } from "./parsers/workday";
import type { JobSourceId } from "./types";

const SLUG = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;

// A board's own careers page, where its hiring software lists every opening; none for a feed.
export function careersUrl(source: JobSourceId, token: string): string | null {
  if (source === "workday") {
    try {
      const board = workdayBoard(token);
      return `https://${board.host}/${board.site}`;
    } catch {
      return null;
    }
  }
  if (source === "zoho") {
    const [host, portal] = token.split("/");
    return host && portal && /^[a-z0-9-]+\.zohorecruit\.(?:com|in|eu|com\.au)$/.test(host)
      ? `https://${host}/jobs/${encodeURIComponent(portal)}`
      : null;
  }
  if (source === "phenom") {
    try {
      return `${phenomSite(token).base}/search-results`;
    } catch {
      return null;
    }
  }
  if (source === "successfactors") return SF_HOST.test(token) ? `https://${token}/search/` : null;
  if (!SLUG.test(token)) return null;
  const slug = encodeURIComponent(token);
  switch (source) {
    case "greenhouse":
      return `https://job-boards.greenhouse.io/${slug}`;
    case "lever":
      return `https://jobs.lever.co/${slug}`;
    case "ashby":
      return `https://jobs.ashbyhq.com/${slug}`;
    case "workable":
      return `https://apply.workable.com/${slug}/`;
    case "recruitee":
      return `https://${slug}.recruitee.com/`;
    case "personio":
      return `https://${slug}.jobs.personio.de/`;
    case "gem":
      return `https://jobs.gem.com/${slug}`;
    case "pinpoint":
      return `https://${slug}.pinpointhq.com/`;
    case "teamtailor":
      return `https://${slug}.teamtailor.com/jobs`;
    case "homerun":
      return `https://${slug}.homerun.co/`;
    case "jazzhr":
      return `https://${slug}.applytojob.com/apply`;
    case "jobscore":
      return `https://careers.jobscore.com/careers/${slug}`;
    case "levereu":
      return `https://jobs.eu.lever.co/${slug}`;
    case "manatal":
      return `https://${slug}.careers-page.com/`;
    case "hrmos":
      return `https://hrmos.co/pages/${slug}/jobs`;
    case "hirehive":
      return `https://${slug}.hirehive.com/`;
    default:
      return null;
  }
}
