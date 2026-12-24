import type { JobSourceId } from "../types";

// Source terms require every job to link to its posting and name its source (docs/job-sources.md).

export type SourceInfo = {
  name: string;
  homeUrl: string;
  termsUrl: string;
  republish: boolean;
  liveText: boolean;
  noPost?: true;
};

export const SOURCE_INFO: Record<JobSourceId, SourceInfo> = {
  greenhouse: {
    name: "Greenhouse",
    homeUrl: "https://www.greenhouse.com",
    termsUrl: "https://docs.greenhouse.io/job-board.html",
    republish: true,
    liveText: true,
  },
  lever: {
    name: "Lever",
    homeUrl: "https://www.lever.co",
    termsUrl: "https://github.com/lever/postings-api",
    republish: true,
    liveText: true,
  },
  ashby: {
    name: "Ashby",
    homeUrl: "https://www.ashbyhq.com",
    termsUrl: "https://developers.ashbyhq.com/docs/public-job-posting-api",
    republish: true,
    liveText: true,
  },
  workable: {
    name: "Workable",
    homeUrl: "https://www.workable.com",
    termsUrl: "https://help.workable.com/hc/en-us/articles/115012771647",
    republish: false,
    liveText: true,
  },
  recruitee: {
    name: "Recruitee",
    homeUrl: "https://recruitee.com",
    termsUrl: "https://docs.recruitee.com/reference/intro-to-careers-site-api",
    republish: false,
    liveText: true,
  },
  personio: {
    name: "Personio",
    homeUrl: "https://www.personio.com",
    termsUrl: "https://developer.personio.de/docs/integration-of-open-positions",
    republish: false,
    liveText: true,
  },
  workday: {
    name: "Workday",
    homeUrl: "https://www.workday.com",
    termsUrl: "https://www.workday.com/en-us/legal/site-terms.html",
    republish: false,
    liveText: true,
  },
  gem: {
    name: "Gem",
    homeUrl: "https://www.gem.com",
    termsUrl: "https://help.gem.com/databases/gem-help-center/the-job-board-api",
    republish: false,
    liveText: true,
  },
  pinpoint: {
    name: "Pinpoint",
    homeUrl: "https://www.pinpointhq.com",
    termsUrl: "https://developers.pinpointhq.com/docs/jobs-json-endpoint",
    republish: false,
    liveText: true,
  },
  jobvite: {
    name: "Jobvite",
    homeUrl: "https://www.jobvite.com",
    termsUrl: "https://careers.jobvite.com/Careers/careersites/FAQ.html",
    republish: false,
    liveText: true,
  },
  teamtailor: {
    name: "Teamtailor",
    homeUrl: "https://www.teamtailor.com",
    termsUrl: "https://support.teamtailor.com/en/articles/11171756-rss-feed-how-to-guide",
    republish: false,
    liveText: true,
  },
  homerun: {
    name: "Homerun",
    homeUrl: "https://www.homerun.co",
    termsUrl: "https://help.homerun.co/en/articles/5013627-how-to-generate-an-xml-feed",
    republish: false,
    liveText: true,
  },
  jazzhr: {
    name: "JazzHR",
    homeUrl: "https://www.jazzhr.com",
    termsUrl: "https://www.jazzhr.com/terms-of-service/",
    republish: false,
    liveText: true,
  },
  zoho: {
    name: "Zoho Recruit",
    homeUrl: "https://www.zoho.com/recruit/",
    termsUrl: "https://help.zoho.com/portal/en/kb/recruit/career-site/articles/rss-feeds",
    republish: false,
    liveText: true,
  },
  jobscore: {
    name: "JobScore",
    homeUrl: "https://www.jobscore.com",
    termsUrl: "https://support.jobscore.com/hc/en-us/articles/202001320",
    republish: false,
    liveText: true,
  },
  levereu: {
    name: "Lever",
    homeUrl: "https://www.lever.co",
    termsUrl: "https://github.com/lever/postings-api",
    republish: true,
    liveText: true,
  },
  successfactors: {
    name: "SAP SuccessFactors",
    homeUrl: "https://www.sap.com/products/hcm/recruiting-software.html",
    termsUrl: "https://www.sap.com/about/legal/terms-of-use.html",
    republish: false,
    liveText: true,
  },
  phenom: {
    name: "Phenom",
    homeUrl: "https://www.phenom.com",
    termsUrl: "https://www.phenom.com/terms-of-use",
    republish: false,
    liveText: true,
  },
  hrmos: {
    name: "HRMOS",
    homeUrl: "https://hrmos.co",
    termsUrl: "https://hrmos.co/terms/hrmos/",
    republish: false,
    liveText: true,
  },
  manatal: {
    name: "Manatal",
    homeUrl: "https://www.manatal.com",
    termsUrl:
      "https://developers.manatal.com/reference/get_career_page_job_posts_open_v1_career_pages__client_slug__job_posts_get",
    republish: false,
    liveText: true,
  },
  hirehive: {
    name: "HireHive",
    homeUrl: "https://www.hirehive.com",
    termsUrl: "https://docs.hirehive.com/website-integration/jobs-api/list",
    republish: false,
    liveText: true,
  },
  softgarden: {
    name: "softgarden",
    homeUrl: "https://softgarden.com",
    termsUrl: "https://softgarden.com/en/terms/",
    republish: false,
    liveText: true,
  },
  pageup: {
    name: "PageUp",
    homeUrl: "https://www.pageuppeople.com",
    termsUrl: "https://www.pageuppeople.com/",
    republish: false,
    liveText: true,
  },
  easycruit: {
    name: "EasyCruit",
    homeUrl: "https://www.easycruit.com",
    termsUrl: "https://www.easycruit.com",
    republish: false,
    liveText: true,
  },
  talentsoft: {
    name: "Talentsoft",
    homeUrl: "https://www.cegid.com/global/",
    termsUrl: "https://www.cegid.com/global/",
    republish: false,
    liveText: true,
  },
  himalayas: {
    name: "Himalayas",
    homeUrl: "https://himalayas.app",
    termsUrl: "https://himalayas.app/terms",
    republish: false,
    liveText: false,
  },
  remoteok: {
    name: "Remote OK",
    homeUrl: "https://remoteok.com",
    termsUrl: "https://remoteok.com/api",
    republish: false,
    liveText: false,
  },
  jobicy: {
    name: "Jobicy",
    homeUrl: "https://jobicy.com",
    termsUrl: "https://jobicy.com/jobs-rss-feed",
    republish: false,
    liveText: true,
  },
  usajobs: {
    name: "USAJOBS",
    homeUrl: "https://www.usajobs.gov",
    termsUrl: "https://developer.usajobs.gov/guides/terms-of-service",
    republish: true,
    liveText: true,
  },
  // CC0: the text may be shown. Contacts are never read.
  jobtech: {
    name: "Arbetsförmedlingen",
    homeUrl: "https://arbetsformedlingen.se/platsbanken",
    termsUrl: "https://jobtechdev.se/en/components/jobsearch",
    republish: true,
    liveText: false,
  },
  // Open data with no copyright or database right (data.mpsv.cz); contact people are never read (GDPR).
  mpsv: {
    name: "Úřad práce ČR",
    homeUrl: "https://up.gov.cz",
    termsUrl: "https://data.mpsv.cz/web/data/vypis-datovych-sad",
    republish: true,
    liveText: false,
  },
  // Open Government Licence v3.0: credited on the terms page. Phones and e-mails are cut out.
  teachingvacancies: {
    name: "Teaching Vacancies",
    homeUrl: "https://teaching-vacancies.service.gov.uk",
    termsUrl: "https://teaching-vacancies.service.gov.uk/pages/terms-and-conditions",
    republish: true,
    liveText: false,
  },
  // The files' names, phones and e-mails are never read.
  seasonaljobs: {
    name: "SeasonalJobs.dol.gov",
    homeUrl: "https://seasonaljobs.dol.gov",
    termsUrl: "https://seasonaljobs.dol.gov/about",
    republish: true,
    liveText: false,
  },
  // Open Government Data License 1.0: credited on the terms page. Contacts are cut out.
  taiwanjobs: {
    name: "TaiwanJobs",
    homeUrl: "https://job.taiwanjobs.gov.tw",
    termsUrl: "https://data.gov.tw/license",
    republish: true,
    liveText: false,
  },
  // Open Government Licence v3.0: credited on the terms page.
  nhsjobs: {
    name: "NHS Jobs",
    homeUrl: "https://www.jobs.nhs.uk",
    termsUrl: "https://www.nhsbsa.nhs.uk/about-nhs-jobs/nhs-jobs-integration-and-benefits",
    republish: true,
    liveText: false,
  },
  // Free to use with a link to trudvsem.ru: credited on the terms page. Contacts are never read.
  trudvsem: {
    name: "Работа в России",
    homeUrl: "https://trudvsem.ru",
    termsUrl: "https://trudvsem.ru/opendata",
    noPost: true,
    republish: true,
    liveText: false,
  },
  google: {
    name: "Google Careers",
    homeUrl: "https://www.google.com/about/careers/applications/",
    termsUrl: "https://policies.google.com/terms",
    republish: false,
    liveText: false,
  },
};

export function sourceCredit(source: JobSourceId): string {
  return `via ${SOURCE_INFO[source].name}`;
}
