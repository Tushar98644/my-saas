import type { JobSourceId } from "../types";

// Loads none of the parsers, as the public pages link through it.

export class FeedShapeError extends Error {
  constructor(source: string) {
    super(`Unexpected ${source} response`);
    this.name = "FeedShapeError";
  }
}

export type WorkdayBoard = { tenant: string; host: string; site: string };

const TENANT = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const SHARD = /^wd\d{1,3}$/;
const SITE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/;

export function workdayBoard(token: string): WorkdayBoard {
  const [host, site, ...rest] = token.split("/");
  const [tenant, shard, ...more] = (host ?? "").split(".");
  if (
    rest.length > 0 ||
    more.length > 0 ||
    !tenant ||
    !shard ||
    !site ||
    !TENANT.test(tenant) ||
    !SHARD.test(shard) ||
    !SITE.test(site)
  )
    throw new FeedShapeError(`bad token ${token}`);
  return { tenant, host: `${tenant}.${shard}.myworkdayjobs.com`, site };
}

const PHENOM_TOKEN =
  /^((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63})\/([a-z]{2,10}(?:-[a-z]{2,10})?)\/([a-z]{2}(?:[-_][a-z]{2,4})?)$/i;

export type PhenomSite = { host: string; base: string };

export function phenomSite(token: string): PhenomSite {
  const match = PHENOM_TOKEN.exec(token);
  if (!match) throw new FeedShapeError(`bad token ${token}`);
  const host = match[1]!.toLowerCase();
  return { host, base: `https://${host}/${match[2]}/${match[3]}` };
}

export const SF_HOST =
  /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/;

const SLUG = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;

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
    case "softgarden":
      return `https://${slug}.softgarden.io/`;
    case "pageup":
      return `https://careers.pageuppeople.com/${slug}/cw/en/listing`;
    case "talentsoft":
      return `https://${slug}.talent-soft.com/`;
    case "easycruit":
      return `https://${slug}.easycruit.com/`;
    default:
      return null;
  }
}
