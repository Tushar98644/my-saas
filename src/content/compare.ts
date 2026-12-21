import { BRAND } from "@/config/brand";
import {
  applicationLimit,
  FREE_JOB_MATCHES,
  FREE_TEMPLATES,
  PLANS,
  PRICES_USD,
  resumeLimit,
} from "@/config/plans";
import type { Format } from "@/i18n/intl";
import type { PluralForms } from "@/i18n/types";
import { HIRING_SYSTEMS } from "@/features/jobs/lib/ats/systems";
import { planPrice } from "@/features/billing/lib/prices";
import { TEMPLATE_INFO } from "@/features/resume/lib/pdf/templates";
import { TEMPLATE_IDS } from "@/features/resume/lib/schema";
import { pluralize } from "@/lib/utils";
import type { Words } from "./words";

export type CompareSource = { label: string; url: string };
// The answer is 2 to 4 words that stand alone; the detail adds to it without repeating it.
export type CompareCell = { answer: string; detail?: string };
export type CompareRow = { label: string; otto: CompareCell; them: CompareCell };
export type CompareNote = { title: string; text: string };

export type Competitor = {
  slug: string;
  name: string;
  site: string;
  summary: string;
  rows: readonly CompareRow[];
  strengths: readonly string[];
  // Each difference rests on a fact about the other product from its cited pages.
  differences: readonly CompareNote[];
  // Plain facts about Otto that say nothing about the other product.
  extras: readonly CompareNote[];
  // Both finish "Pick <name> if …", so each starts in lower case.
  pickThem: string;
  pickOtto: string;
  sources: readonly CompareSource[];
  // The day every fact about this product was read from its own pages.
  checked: string;
  // Set when the product's site shows each country its own prices; the ones here were shown in India.
  pricedByCountry?: boolean;
  // Set when the facts are as the product's own pages listed them that month, not read on the day in checked.
  asListed?: boolean;
  // The paid plan's price for one month in US dollars, as its pricing page shows it, said on the page's first screen
  // beside Otto's free check. Only for a plain monthly price (not weekly, yearly or by country). checked is the day
  // it was read when that's later than the product's own checked day.
  monthly?: { plan: string; usd: number; checked?: string };
  // English search title and description shaped like what buyers search ("<name> free plan and pricing");
  // without them, or in another language, the page uses the "<name> alternative" pattern.
  search?: { title: string; description: string };
};

const freeFormats = FREE_TEMPLATES.map((id) => TEMPLATE_INFO[id].name).join(" and ");
const systemCount = Object.keys(HIRING_SYSTEMS).length;
const fixes = PLANS.free.limits.fix;
const proMonthly = planPrice("pro", "month");
const proWeek = planPrice("pro", "week");
const proThreeMonths = planPrice("pro", "3month");

const OTTO_SIDE = {
  what: {
    answer: "A full job-hunt pipeline",
    detail: `Check and build your resume, then find open jobs ranked for it every day. A Chrome extension shows your match on any job post and fills in the application.`,
  },
  score: {
    answer: "Every point shown",
    detail:
      "The free job-match check scores your resume against a job post out of 100 and shows every point: skills, title, years, degree, file and place.",
  },
  free: {
    answer: `${pluralize(resumeLimit("free"), "resume")}, no card`,
    detail: `Check, fix and download it as a PDF in ${freeFormats}, with ${fixes} line fixes a month from Otto, and your ${FREE_JOB_MATCHES} closest job matches.`,
  },
  paid: {
    answer: `Pro: ${proMonthly} a month`,
    detail: `Or ${proWeek} for 1 week, or ${proThreeMonths} for 3 months. Cancel anytime.`,
  },
  downloads: {
    answer: "Free PDFs, no cap",
    detail: `In ${freeFormats}. Every format and Word (.docx) downloads come with Pro.`,
  },
  formats: {
    answer: `${TEMPLATE_IDS.length} formats, ${FREE_TEMPLATES.length} free`,
    detail: `Each copies a widely used resume layout: ${freeFormats} on Free, every one on Pro.`,
  },
  jobs: {
    answer: "Matched to your resume",
    detail: `Open jobs from companies' careers pages and public job feeds, read every day. Free shows your ${FREE_JOB_MATCHES} closest; Pro shows every match.`,
  },
  systems: {
    answer: `Spots ${systemCount} hiring systems`,
    detail: "From a job link, with sourced notes on how each one handles applications.",
  },
  apply: {
    answer: "You press Submit",
    detail: `Otto for Chrome shows your match on the job post. On ${PLANS.pro.name}, Fill with Otto fills in the form from your resume; you check it and send it.`,
  },
} as const satisfies Record<string, CompareCell>;

const SHOWN_SCORE: CompareNote = {
  title: "A score that shows every point",
  text: "There's no standard ATS score: each hiring system ranks applicants its own way, and none shows you a number. Otto's free job-match check gives a score out of 100 and shows where every point comes from: skills, title, years, degree, file and place.",
};

const FREE_PDFS: CompareNote = {
  title: "PDF downloads are free",
  text: `Checking, editing and downloading one resume as a PDF costs nothing, with no cap on downloads.`,
};

const EMPLOYER_JOBS: CompareNote = {
  title: "Jobs from employers' own sites",
  text: "Otto reads companies' careers pages and public job feeds every day and ranks the jobs against your resume. Pro opens the link to each original post.",
};

const SOURCED_NOTES: CompareNote = {
  title: "Sourced hiring-system notes",
  text: `Otto's notes on ${systemCount} hiring systems each link to the page they come from.`,
};

const READ_BACK: CompareNote = {
  title: "Formats tested by reading them back",
  text: "Every format is one column of real text, and each PDF is tested by reading it back.",
};

const jobscan = {
  slug: "jobscan",
  name: "Jobscan",
  site: "https://www.jobscan.co/",
  monthly: { plan: "Jobscan Premium", usd: 49.95, checked: "2026-12-17" },
  summary:
    "Jobscan is a resume scanner: it compares your resume with a job post and gives a match rate. Around it sit a resume builder, a job tracker, job matches, LinkedIn help, cover letters, auto-apply and interview practice.",
  rows: [
    {
      label: "What it is",
      otto: OTTO_SIDE.what,
      them: {
        answer: "A resume scanner",
        detail:
          "It compares your resume with a job post and gives a match rate, plus a resume builder, job tracker, job matches, LinkedIn optimization, a cover letter generator, auto-apply and AI interview practice.",
      },
    },
    {
      label: "Score",
      otto: OTTO_SIDE.score,
      them: {
        answer: "A match rate",
        detail:
          "One for each scan, with a target of at least 75%. It rests on hard skills first, then education level (only when the post asks for an advanced degree), job title, soft skills and other keywords.",
      },
    },
    {
      label: "Free plan",
      otto: OTTO_SIDE.free,
      them: {
        answer: "Free monthly scans",
        detail:
          "Resume scans each month (five, per Jobscan's blog), the resume builder, and a 7-day Premium trial.",
      },
    },
    {
      label: "Paid plans",
      otto: OTTO_SIDE.paid,
      them: {
        answer: "Premium, monthly or quarterly",
        detail: "Jobscan lists its prices on its plan page.",
      },
    },
    {
      label: "Jobs",
      otto: OTTO_SIDE.jobs,
      them: {
        answer: "Matches and auto-apply",
        detail:
          "Jobs matched to your resume. With auto-apply, you review each application before it's sent.",
      },
    },
    {
      label: "Hiring systems",
      otto: OTTO_SIDE.systems,
      them: {
        answer: "Detects known systems",
        detail:
          "It names the applicant tracking system on a job posting when it recognizes the company's system.",
      },
    },
  ],
  strengths: [
    "A match rate with a published method: hard skills count most, then education level (when the post asks for an advanced degree), job title, soft skills and other keywords.",
    "For companies on its supported list, it detects which applicant tracking system a job posting uses and tunes its tips to it.",
    "A wide toolkit around the scanner: LinkedIn optimization, a cover letter generator, AI interview practice, and auto-apply that you review before anything is sent.",
    "Free resume scans every month, before you pay anything.",
  ],
  differences: [SHOWN_SCORE],
  extras: [FREE_PDFS, EMPLOYER_JOBS, SOURCED_NOTES],
  pickThem:
    "you want a match-rate number for each application, help with your LinkedIn profile, or auto-apply.",
  pickOtto: "you want a free match score that shows every point, with no account.",
  sources: [
    { label: "Jobscan home page", url: "https://www.jobscan.co/" },
    { label: "Jobscan tutorial", url: "https://www.jobscan.co/jobscan-tutorial" },
    {
      label: "Jobscan blog, “Jobscan vs Rezi” (June 18, 2026)",
      url: "https://www.jobscan.co/blog/jobscan-vs-rezi/",
    },
    {
      label: "Jobscan blog, “Jobscan vs Huntr” (August 7, 2026)",
      url: "https://www.jobscan.co/blog/jobscan-vs-huntr/",
    },
  ],
  checked: "2026-11-18",
} as const satisfies Competitor;

export const REZI_PRO_USD = 29;

const rezi = {
  slug: "rezi",
  name: "Rezi",
  site: "https://www.rezi.ai/",
  monthly: { plan: "Rezi Pro", usd: REZI_PRO_USD },
  summary:
    "Rezi is an AI resume builder with its own resume score, keyword targeting, a resume checker, a cover letter generator, AI interview practice and job search.",
  rows: [
    {
      label: "What it is",
      otto: OTTO_SIDE.what,
      them: {
        answer: "An AI resume builder",
        detail:
          "With an AI resume agent, a resume checker and keyword scanner, a cover letter generator, AI interview practice and job search.",
      },
    },
    {
      label: "Score",
      otto: OTTO_SIDE.score,
      them: {
        answer: "The Rezi Score",
        detail:
          "It checks your resume against 23 key metrics, section by section. Limited on Free, full on Pro.",
      },
    },
    {
      label: "Free plan",
      otto: OTTO_SIDE.free,
      them: {
        answer: "1 resume, 3 PDFs",
        detail: "Plus 1 AI interview. The Rezi Score and AI keyword targeting are limited.",
      },
    },
    {
      label: "Paid plans",
      otto: OTTO_SIDE.paid,
      them: {
        answer: `Pro: $${REZI_PRO_USD} a month`,
        detail:
          "With unlimited resumes, PDF downloads and AI interviews, and one expert review a month. Lifetime: $149 once, with Pro's features but no monthly review.",
      },
    },
    {
      label: "Downloads",
      otto: OTTO_SIDE.downloads,
      them: { answer: "3 PDFs on Free", detail: "Unlimited on Pro." },
    },
    { label: "Jobs", otto: OTTO_SIDE.jobs, them: { answer: "A job search tool" } },
  ],
  strengths: [
    "A detailed score: the Rezi Score checks 23 metrics, section by section.",
    "A Lifetime plan: pay $149 once instead of a subscription.",
    "One expert resume review a month on Pro.",
    "A 100% money-back guarantee within 30 days on Pro and Lifetime.",
    "AI interview practice, with one interview on Free.",
  ],
  differences: [
    SHOWN_SCORE,
    { ...FREE_PDFS, text: `${FREE_PDFS.text} Rezi's Free plan includes 3 PDF downloads.` },
    {
      title: "A lower monthly price",
      text: `Otto Pro is ${proMonthly} a month; Rezi Pro is $${REZI_PRO_USD} a month.`,
    },
  ],
  extras: [EMPLOYER_JOBS],
  pickThem:
    "you want a detailed resume score, a one-time Lifetime plan, monthly expert reviews or AI interview practice.",
  pickOtto:
    "you want free PDF downloads with no cap, a match score that shows every point, and AI help for less each month.",
  sources: [
    { label: "Rezi pricing page", url: "https://www.rezi.ai/pricing" },
    { label: "Rezi home page", url: "https://www.rezi.ai/" },
  ],
  checked: "2026-11-22",
} as const satisfies Competitor;

const kickresume = {
  slug: "kickresume",
  name: "Kickresume",
  site: "https://www.kickresume.com/en/",
  summary:
    "Kickresume is a resume and cover letter builder with an AI writer, an ATS resume checker, personal websites, a job board and mobile apps.",
  rows: [
    {
      label: "What it is",
      otto: OTTO_SIDE.what,
      them: {
        answer: "Resume and letter builder",
        detail:
          "With an AI writer, an ATS resume checker, a personal website builder, a job board, and iOS and Android apps.",
      },
    },
    {
      label: "Free plan",
      otto: OTTO_SIDE.free,
      them: {
        answer: "4 basic resume templates",
        detail:
          "Plus 4 cover letter templates, 1 basic website template and unlimited downloads. The AI writer and the resume checker aren't included.",
      },
    },
    {
      label: "Paid plans",
      otto: OTTO_SIDE.paid,
      them: {
        answer: "Premium, priced by country",
        detail:
          "$9 for one month, $18 for three or $48 for a year. It adds 40+ templates, the AI writer, the ATS resume checker, LinkedIn and PDF import, and the mobile apps.",
      },
    },
    {
      label: "Downloads",
      otto: OTTO_SIDE.downloads,
      them: { answer: "Unlimited on every plan" },
    },
    {
      label: "Templates",
      otto: OTTO_SIDE.formats,
      them: {
        answer: "40+ on Premium",
        detail: "4 on Free. Premium adds more colors and fonts.",
      },
    },
  ],
  strengths: [
    "Many more designs: 40+ resume templates on Premium, with matching cover letters.",
    "Unlimited downloads, even on Free.",
    "A personal website builder, a job board, and apps for iOS and Android.",
    "Premium is free for students who verify with ISIC, ITIC or UNiDAYS.",
    "A 14-day money-back guarantee on paid plans.",
  ],
  differences: [
    {
      title: "A resume check on Free",
      text: "Otto's free recruiter view shows the text hiring software pulls from your file, with a plain reason for each problem. Kickresume's ATS resume checker comes with Premium.",
    },
    {
      title: "AI help on Free",
      text: `Free includes ${fixes} line fixes a month with Otto. Kickresume's AI writer comes with Premium.`,
    },
  ],
  extras: [READ_BACK, EMPLOYER_JOBS],
  pickThem:
    "you want lots of designs, a personal website, mobile apps, or free Premium as a student.",
  pickOtto: "you want a resume check and AI line fixes on the free plan.",
  sources: [
    { label: "Kickresume pricing page", url: "https://www.kickresume.com/en/pricing/" },
    { label: "Kickresume home page", url: "https://www.kickresume.com/en/" },
  ],
  checked: "2026-11-22",
  pricedByCountry: true,
  // Search Console, 2026-12-16: the page shows for "kickresume" at about 11 with no clicks; the searches
  // that decide a purchase ask whether it is free and what it costs.
  search: {
    title: "Kickresume free plan and pricing, compared with Otto Sensei",
    description: `Is Kickresume free? Free has 4 basic templates; its AI writer and ATS checker need Premium. Otto Sensei's Free has a resume check and ${fixes} AI fixes a month.`,
  },
} as const satisfies Competitor;

const resumeio = {
  slug: "resume-io",
  name: "Resume.io",
  site: "https://resume.io/",
  summary:
    "Resume.io is a resume and cover letter builder with an AI writer, an ATS scorer and 500+ resume examples. Around it sit a job board, recruiter matching, an auto-apply service, interview practice and a salary analyzer.",
  rows: [
    {
      label: "What it is",
      otto: OTTO_SIDE.what,
      them: {
        answer: "Resume and letter builder",
        detail:
          "With an AI writer, an ATS scorer, a job board, recruiter matching, auto-apply by its team, interview practice, a salary analyzer and courses.",
      },
    },
    {
      label: "Free plan",
      otto: OTTO_SIDE.free,
      them: {
        answer: "1 resume, TXT downloads",
        detail:
          "One resume and one cover letter, downloads in TXT only, and limited sharing and analytics.",
      },
    },
    {
      label: "Paid plans",
      otto: OTTO_SIDE.paid,
      them: {
        answer: "Weekly or yearly plans",
        detail:
          "Priced by country, with unlimited resumes, cover letters and PDF downloads. The plan cards say one-time payment; its FAQ says a 7-day trial becomes a monthly membership unless you cancel.",
      },
    },
    {
      label: "Downloads",
      otto: OTTO_SIDE.downloads,
      them: {
        answer: "TXT only on Free",
        detail: "PDF downloads come with a paid plan, and its templates download to Word or PDF.",
      },
    },
  ],
  strengths: [
    "A large library: 500+ resume examples by job, and resume and cover letter templates in many styles.",
    "Tools past the resume: a job board, interview practice, a salary analyzer and courses.",
    "Recruiter Match, which it says sends your resume to recruiters, and Auto Apply, where its team applies to jobs for you.",
    "A 7-day money-back guarantee, no questions asked.",
  ],
  differences: [
    {
      ...FREE_PDFS,
      text: `${FREE_PDFS.text} Resume.io's free plan downloads in TXT only.`,
    },
    {
      title: "Billed by the month",
      text: "Otto Pro is billed every week, every month or every 3 months, and you cancel from your account. Resume.io sells a one-week or a one-year plan.",
    },
  ],
  extras: [SHOWN_SCORE, EMPLOYER_JOBS],
  pickThem:
    "you want a big library of designs and examples, Word downloads, or help with applying and salary talks.",
  pickOtto:
    "you want free PDF downloads and a plain check of what hiring software reads from your file.",
  sources: [
    { label: "Resume.io pricing page", url: "https://resume.io/pricing" },
    { label: "Resume.io home page", url: "https://resume.io/" },
  ],
  checked: "2026-11-22",
  pricedByCountry: true,
} as const satisfies Competitor;

const enhancv = {
  slug: "enhancv",
  name: "Enhancv",
  site: "https://enhancv.com/",
  summary:
    "Enhancv is an AI resume builder with hundreds of templates, an ATS check, one-click tailoring to a job post, resume translation, AI mock interviews, a job board and a job tracker.",
  rows: [
    {
      label: "What it is",
      otto: OTTO_SIDE.what,
      them: {
        answer: "An AI resume builder",
        detail:
          "With content suggestions, an ATS check and resume feedback, tailoring with a match score, translation, a cover letter generator, interview help, a job board and a tracker.",
      },
    },
    {
      label: "Score",
      otto: OTTO_SIDE.score,
      them: {
        answer: "An ATS score",
        detail:
          "Its resume feedback gives an ATS score, and tailoring shows a match score for a job post.",
      },
    },
    {
      label: "Free plan",
      otto: OTTO_SIDE.free,
      them: {
        answer: "Free for 7 days",
        detail:
          "All templates and design tools, basic sections, up to 12 section items, and Enhancv branding.",
      },
    },
    {
      label: "Paid plans",
      otto: OTTO_SIDE.paid,
      them: {
        answer: "Pro, priced by country",
        detail:
          "Billed monthly, every 3 months or every 6 months. Adds up to 300 resumes and cover letters, content suggestions, the ATS check, Pro sections and no branding.",
      },
    },
    {
      label: "Downloads",
      otto: OTTO_SIDE.downloads,
      them: { answer: "PDF, not Word", detail: "Its FAQ says resumes download as a PDF." },
    },
  ],
  strengths: [
    "Hundreds of templates, tens of sections and thousands of design options, including sections like Day of My Life.",
    "Resume translation into languages such as French, German, Spanish, Arabic, Chinese, Japanese and Hindi.",
    "One-click tailoring: paste a job ad and it shows what to add, with a match score.",
    "A job board, a job tracker with reminders, a Chrome extension and AI mock interviews.",
  ],
  differences: [
    {
      title: "A free plan with no end date",
      text: "Otto's Free plan has no time limit. Enhancv's Free plan is valid for 7 days.",
    },
    SHOWN_SCORE,
  ],
  extras: [FREE_PDFS, EMPLOYER_JOBS],
  pickThem:
    "you want many designs and sections, resume translation, or AI mock interviews in one place.",
  pickOtto: "you want a free plan with no time limit and a match score that shows every point.",
  sources: [
    { label: "Enhancv pricing page", url: "https://enhancv.com/pricing/" },
    { label: "Enhancv home page", url: "https://enhancv.com/" },
  ],
  checked: "2026-11-22",
  pricedByCountry: true,
} as const satisfies Competitor;

const novoresume = {
  slug: "novoresume",
  name: "Novoresume",
  site: "https://novoresume.com/",
  summary:
    "Novoresume is a resume and cover letter builder with designed templates, an ATS checker and AI writing tools, sold as a subscription or as a one-month pass.",
  rows: [
    {
      label: "What it is",
      otto: OTTO_SIDE.what,
      them: {
        answer: "Resume and letter builder",
        detail:
          "With designed templates, an ATS checker that scores your file, AI writing tools and a cover letter builder on Pro.",
      },
    },
    {
      label: "Free plan",
      otto: OTTO_SIDE.free,
      them: {
        answer: "1 resume, 1 page",
        detail:
          "8 templates, 30 colour themes, 2 AI credits a month and the ATS checker. It doesn't expire, and the PDF carries Novoresume branding.",
      },
    },
    {
      label: "Paid plans",
      otto: OTTO_SIDE.paid,
      them: {
        answer: "Pro, priced by country",
        detail:
          "Monthly, quarterly or yearly until you cancel, or a one-month Pass charged once. Pro adds up to 144 documents of 25 pages, every template, the cover letter builder and 40 AI credits a month.",
      },
    },
    {
      label: "Downloads",
      otto: OTTO_SIDE.downloads,
      them: {
        answer: "Branded PDF on Free",
        detail:
          "Pro removes the branding. A download that asks you to upgrade works once Pro features are swapped for free ones.",
      },
    },
  ],
  strengths: [
    "No subscription needed: the one-month Pass charges once, with nothing to cancel.",
    "A free plan that doesn't expire, with an ATS checker included.",
    "Lots of design control on Pro: every template, 74 colour themes, 12 fonts, custom layouts and creative backgrounds.",
    "A 14-day money-back guarantee on your first upgrade.",
  ],
  differences: [
    {
      title: "Free PDFs without branding",
      text: "Otto puts no branding on the PDFs you download for free. Novoresume's free PDFs carry its branding.",
    },
    SHOWN_SCORE,
  ],
  extras: [FREE_PDFS, EMPLOYER_JOBS],
  pickThem:
    "you want designed templates with colours and icons, or a one-month pass with nothing to cancel.",
  pickOtto: "you want free PDFs without branding and a match score that shows every point.",
  sources: [
    { label: "Novoresume pricing page", url: "https://novoresume.com/pricing" },
    { label: "Novoresume home page", url: "https://novoresume.com/" },
  ],
  checked: "2026-11-22",
  pricedByCountry: true,
} as const satisfies Competitor;

const zety = {
  slug: "zety",
  name: "Zety",
  site: "https://zety.com/",
  summary:
    "Zety is an online resume builder. Its free tier downloads in TXT, and a paid plan adds PDF and Word downloads: a 14-day trial that renews every 4 weeks, or a year paid upfront.",
  rows: [
    {
      label: "What it is",
      otto: OTTO_SIDE.what,
      them: { answer: "An online resume builder" },
    },
    {
      label: "Free plan",
      otto: OTTO_SIDE.free,
      them: { answer: "A free tier", detail: "Downloads in TXT only." },
    },
    {
      label: "Paid plans",
      otto: OTTO_SIDE.paid,
      them: {
        answer: "$1.95 for 14 days",
        detail:
          "The trial renews at $25.95 every 4 weeks. Or pay $71.40 upfront for a year ($5.95 a month). A 14-day money-back guarantee.",
      },
    },
    {
      label: "Downloads",
      otto: OTTO_SIDE.downloads,
      them: { answer: "TXT only on Free", detail: "PDF and Word downloads need a paid plan." },
    },
  ],
  strengths: [
    "A 14-day trial for $1.95, to try the paid plan before it renews.",
    "Word downloads as well as PDF on a paid plan.",
    "A yearly option at $71.40 upfront, which works out to $5.95 a month.",
    "A 14-day money-back guarantee.",
  ],
  differences: [
    { ...FREE_PDFS, text: `${FREE_PDFS.text} Zety's free tier downloads in TXT only.` },
    {
      title: "A lower price month to month",
      text: `Otto Pro is ${proMonthly} a month, billed monthly. Zety's $1.95 trial renews at $25.95 every 4 weeks.`,
    },
  ],
  extras: [SHOWN_SCORE, EMPLOYER_JOBS],
  pickThem: "you'd pay for a year upfront to get the lowest monthly price.",
  pickOtto: "you want free PDF downloads and a lower price month to month.",
  sources: [{ label: "Zety pricing page", url: "https://zety.com/pricing" }],
  checked: "2026-11-22",
  asListed: true,
} as const satisfies Competitor;

const teal = {
  slug: "teal",
  name: "Teal",
  site: "https://www.tealhq.com/",
  summary:
    "Teal is a resume app with a free plan and a paid plan, Teal+, billed by the week, every 30 days or every 90 days.",
  rows: [
    {
      label: "What it is",
      otto: OTTO_SIDE.what,
      them: { answer: "A resume app", detail: "With a free plan and a paid plan, Teal+." },
    },
    {
      label: "Free plan",
      otto: OTTO_SIDE.free,
      them: { answer: "Yes, a free plan" },
    },
    {
      label: "Paid plans",
      otto: OTTO_SIDE.paid,
      them: { answer: "Teal+: $13 a week", detail: "Or $29 every 30 days, or $79 every 90 days." },
    },
  ],
  strengths: [
    "A free plan to start with.",
    "Teal+ for a single week at $13, for a short, focused search.",
    "Teal+ for $79 every 90 days, about $26 a month, for a longer search.",
  ],
  differences: [
    {
      title: "A lower monthly price",
      text: `Otto Pro is ${proMonthly} a month. Teal+ is $29 every 30 days.`,
    },
  ],
  extras: [FREE_PDFS, SHOWN_SCORE, EMPLOYER_JOBS],
  pickThem: "you want to pay for a single week, or for 90 days at a time.",
  pickOtto: "you want free PDF downloads and a lower price each month.",
  sources: [
    {
      label: "Teal help center, “Teal vs Teal+”",
      url: "https://help.tealhq.com/en/articles/9530153-teal-vs-teal",
    },
    {
      label: "Teal blog, “Best resume apps”",
      url: "https://www.tealhq.com/post/best-resume-apps",
    },
  ],
  checked: "2026-11-22",
  asListed: true,
} as const satisfies Competitor;

const canva = {
  slug: "canva",
  name: "Canva",
  site: "https://www.canva.com/",
  summary:
    "Canva is a general design tool rather than a resume tool: resumes are one of the things you can design with it. It has a free plan with free templates and a paid plan, Canva Pro.",
  rows: [
    {
      label: "What it is",
      otto: OTTO_SIDE.what,
      them: {
        answer: "A general design tool",
        detail: "Resumes are one of the things you can make with it; it isn't built only for them.",
      },
    },
    {
      label: "Free plan",
      otto: OTTO_SIDE.free,
      them: { answer: "Free, with templates", detail: "Its free plan includes free templates." },
    },
    {
      label: "Paid plans",
      otto: OTTO_SIDE.paid,
      them: {
        answer: "Canva Pro, by country",
        detail: "Prices vary by country, so check Canva's pricing page for yours.",
      },
    },
  ],
  strengths: [
    "One tool for your resume and your other designs.",
    "A free plan with free templates to start from.",
    "Canva Pro is priced for each country.",
  ],
  differences: [
    {
      title: "Made for job seekers",
      text: "Otto is built only for resumes and job applications: it shows the text hiring software reads from your file and names each problem. Canva is a general design tool.",
    },
  ],
  extras: [READ_BACK, FREE_PDFS, EMPLOYER_JOBS],
  pickThem: "you want one tool for your resume and your other designs.",
  pickOtto:
    "you want a tool made for job applications that checks what hiring software reads from your resume.",
  sources: [{ label: "Canva Pro pricing page", url: "https://www.canva.com/en_in/pro/" }],
  checked: "2026-11-22",
  asListed: true,
} as const satisfies Competitor;

const simplify = {
  slug: "simplify",
  name: "Simplify",
  site: "https://simplify.jobs/",
  monthly: { plan: "Simplify+", usd: 39.99 },
  summary:
    "Simplify is a job search app: a job board with matches, Copilot to autofill applications in your browser, a job tracker and a resume builder. Simplify+ adds AI resume tailoring, AI cover letters and Autopilot, which sends applications to jobs you choose.",
  rows: [
    {
      label: "What it is",
      otto: OTTO_SIDE.what,
      them: {
        answer: "Job board and autofill",
        detail:
          "Job matches, Copilot to autofill applications in your browser, a job tracker with Gmail, and a resume builder. Autopilot applies to jobs you choose.",
      },
    },
    {
      label: "Free plan",
      otto: OTTO_SIDE.free,
      them: {
        answer: "Yes, core tools free",
        detail: "Job search and matches, Copilot autofill, the resume builder and the job tracker.",
      },
    },
    {
      label: "Paid plans",
      otto: OTTO_SIDE.paid,
      them: {
        answer: "Simplify+: $39.99 a month",
        detail:
          "Or $19.99 a week, or $89.99 every 3 months. It adds AI resume tailoring, AI cover letters and answers, email drafts, referral tools and 100 Autopilot credits a week.",
      },
    },
    {
      label: "Applying",
      otto: OTTO_SIDE.apply,
      them: {
        answer: "Autofill, or Autopilot",
        detail:
          "Copilot fills in forms for you to send. Autopilot submits applications for you, using one credit for each one sent.",
      },
    },
  ],
  strengths: [
    "Free autofill with Copilot, and a free job tracker with Gmail integration.",
    "A job board with matches, free to search.",
    "Autopilot can send applications to jobs you choose, with 100 credits a week on Simplify+.",
    "Simplify+ for a single week at $19.99, for a short search.",
  ],
  differences: [
    {
      title: "A lower monthly price",
      text: `Otto Pro is ${proMonthly} a month. Simplify+ is $39.99 a month.`,
    },
    {
      title: "AI line fixes on Free",
      text: `Free includes ${fixes} line fixes a month with Otto. Simplify's AI resume tailoring comes with Simplify+.`,
    },
  ],
  extras: [READ_BACK, SOURCED_NOTES],
  pickThem:
    "you want free autofill and a job board, or want applications sent for you to jobs you pick.",
  pickOtto:
    "you want a lower monthly price, AI line fixes on the free plan, and to press Submit yourself.",
  sources: [
    {
      label: "Simplify help center, “What's included in Simplify+ (features and pricing)”",
      url: "https://help.simplify.jobs/articles/5623502-whats-included-in-simplify-features-and-pricing",
    },
    {
      label: "Simplify help center, “Autopilot credits and failed applications”",
      url: "https://help.simplify.jobs/articles/4455305-autopilot-credits-and-failed-applications",
    },
    { label: "Simplify FAQ", url: "https://simplify.jobs/faq" },
  ],
  checked: "2026-12-10",
} as const satisfies Competitor;

const huntr = {
  slug: "huntr",
  name: "Huntr",
  site: "https://huntr.co/",
  monthly: { plan: "Huntr Pro", usd: 40 },
  summary:
    "Huntr is a job search app built around a job tracker, with a resume builder, AI job-tailored resumes, cover letters, a resume checker, application autofill and a Chrome job clipper.",
  rows: [
    {
      label: "What it is",
      otto: OTTO_SIDE.what,
      them: {
        answer: "Job tracker and resumes",
        detail:
          "A tracker for jobs, contacts and interviews, with a resume builder, AI job-tailored resumes, cover letters, a resume checker and application autofill.",
      },
    },
    {
      label: "Free plan",
      otto: OTTO_SIDE.free,
      them: {
        answer: "Yes, always free",
        detail:
          "Unlimited base resumes, PDF export, every template, 2 job-tailored resumes, tracking for up to 100 jobs, and unlimited contacts and autofills.",
      },
    },
    {
      label: "Paid plans",
      otto: OTTO_SIDE.paid,
      them: {
        answer: "Pro: $40 a month",
        detail:
          "Or $90 every 3 months, or $160 every 6 months. It adds unlimited tailored resumes, AI cover letters, AI resume reviews and unlimited job tracking.",
      },
    },
    {
      label: "Templates",
      otto: OTTO_SIDE.formats,
      them: { answer: "All of them free" },
    },
  ],
  strengths: [
    "A free tracker for up to 100 jobs, with contacts, interviews, a map view and a Chrome job clipper.",
    "Unlimited base resumes, PDF export and every template on Free.",
    "Unlimited application autofills on Free.",
    "Pro for $160 every 6 months, about $26.66 a month, for a longer search.",
  ],
  differences: [
    {
      title: "A lower monthly price",
      text: `Otto Pro is ${proMonthly} a month. Huntr Pro is $40 a month.`,
    },
  ],
  extras: [SHOWN_SCORE, EMPLOYER_JOBS, READ_BACK],
  pickThem:
    "you want a free tracker for up to 100 jobs, unlimited autofills and every template at no cost.",
  pickOtto: "you want a lower monthly price and open jobs ranked for your resume every day.",
  sources: [{ label: "Huntr pricing page", url: "https://huntr.co/pricing" }],
  checked: "2026-12-10",
} as const satisfies Competitor;

const jobright = {
  slug: "jobright",
  name: "Jobright",
  site: "https://jobright.ai/",
  summary:
    "Jobright is an AI job search app: job matches from your resume, one-click autofill on common hiring systems, job-tailored resumes, referral connections and an AI career copilot called Orion. Its prices show in your account rather than on its public pages.",
  rows: [
    {
      label: "What it is",
      otto: OTTO_SIDE.what,
      them: {
        answer: "AI job matching app",
        detail:
          "Job matches from your resume, one-click autofill on hiring systems such as Workday, Greenhouse and Lever, tailored resumes, referral connections and an AI copilot, Orion.",
      },
    },
    {
      label: "Free plan",
      otto: OTTO_SIDE.free,
      them: {
        answer: "Free to start",
        detail:
          "Its pages invite you to try it for free; which features and limits you get depends on your plan.",
      },
    },
    {
      label: "Paid plans",
      otto: OTTO_SIDE.paid,
      them: {
        answer: "Shown in your account",
        detail:
          "Its pages say it offers different plans, and ask you to check the plan details, price and renewal terms there.",
      },
    },
    {
      label: "Jobs",
      otto: OTTO_SIDE.jobs,
      them: {
        answer: "AI job matches",
        detail:
          "Ranked from your resume and preferences, plus a list of U.S. remote jobs it says is updated hourly.",
      },
    },
  ],
  strengths: [
    "AI job matches from your resume, and a list of U.S. remote jobs updated hourly.",
    "One-click autofill on many hiring systems, including Workday, Greenhouse, Lever, iCIMS and Ashby.",
    "Referral help: it finds alumni and hiring managers to contact, with outreach templates.",
    "An AI career copilot, Orion, for questions during the search.",
  ],
  differences: [
    {
      title: "Prices on the page",
      text: `Otto's prices are public: Pro is ${proMonthly} a month, ${proWeek} for 1 week or ${proThreeMonths} for 3 months. Jobright's pages ask you to check plan details and prices in your account.`,
    },
  ],
  extras: [FREE_PDFS, SHOWN_SCORE, READ_BACK],
  pickThem: "you want AI job matches, autofill on many hiring systems and help finding referrals.",
  pickOtto: "you want to see every price before you sign up, and free PDF downloads.",
  sources: [
    { label: "Jobright home page", url: "https://jobright.ai/" },
    { label: "Jobright AI job matching page", url: "https://jobright.ai/ai-job-match" },
    { label: "Jobright AI resume builder page", url: "https://jobright.ai/ai-resume-builder" },
    { label: "Jobright autofill page", url: "https://jobright.ai/job-autofill" },
    { label: "Jobright referral page", url: "https://jobright.ai/job-referral" },
    { label: "Jobright remote jobs page", url: "https://jobright.ai/remote-jobs" },
  ],
  checked: "2026-12-10",
} as const satisfies Competitor;

const lazyapply = {
  slug: "lazyapply",
  name: "LazyApply",
  site: "https://lazyapply.com/",
  summary:
    "LazyApply is an auto-apply tool: its Job GPT fills in and sends applications on job sites such as Greenhouse, Dice, Indeed and ZipRecruiter, and it can email employees at those companies about referrals.",
  rows: [
    {
      label: "What it is",
      otto: OTTO_SIDE.what,
      them: {
        answer: "An auto-apply tool",
        detail:
          "Its Job GPT applies to jobs for you on sites such as Greenhouse, Dice, Indeed and ZipRecruiter, with referral emails and an analytics dashboard.",
      },
    },
    {
      label: "Free plan",
      otto: OTTO_SIDE.free,
      them: {
        answer: "No free plan",
        detail: "Every plan is paid by the year. Its search of remote jobs is free to use.",
      },
    },
    {
      label: "Paid plans",
      otto: OTTO_SIDE.paid,
      them: {
        answer: "From $99 a year",
        detail:
          "Basic: $99 a year for 15 applications a day. Premium: $149 for 150 a day. Ultimate: $999 for 1,500 a day. A 30-day refund policy.",
      },
    },
    {
      label: "Applying",
      otto: OTTO_SIDE.apply,
      them: {
        answer: "Applies for you",
        detail:
          "It fills in and sends applications from your details; how many a day depends on the plan.",
      },
    },
  ],
  strengths: [
    "Sends applications for you across several job sites, up to 1,500 a day on Ultimate.",
    "Referral emails to employees at the companies you apply to.",
    "Yearly plans from $99, about $8.25 a month.",
    "A 30-day refund policy, if you ask within 30 days of buying.",
  ],
  differences: [
    {
      title: "A free plan",
      text: "Otto's Free plan checks, fixes and downloads a resume at no cost. LazyApply's plans are all paid by the year.",
    },
    {
      title: "You send each application",
      text: "Otto fills in the form and leaves the final check and Submit to you. LazyApply sends applications for you.",
    },
  ],
  extras: [EMPLOYER_JOBS, SHOWN_SCORE],
  pickThem: "you want applications sent for you in volume, with referral emails to employees.",
  pickOtto: "you want a free plan, and to check each application and press Submit yourself.",
  sources: [{ label: "LazyApply pricing page", url: "https://lazyapply.com/pricing" }],
  checked: "2026-12-10",
} as const satisfies Competitor;

const careerflow = {
  slug: "careerflow",
  name: "Careerflow",
  site: "https://www.careerflow.ai/",
  monthly: { plan: "Careerflow Premium", usd: 23.99 },
  summary:
    "Careerflow is a career platform with an AI resume builder, a job tracker, a LinkedIn optimizer, AI cover letters, job autofill, a networking tracker and AI mock interviews, plus paid expert reviews.",
  rows: [
    {
      label: "What it is",
      otto: OTTO_SIDE.what,
      them: {
        answer: "A career toolkit",
        detail:
          "An AI resume builder, job tracker, LinkedIn optimizer, AI cover letters, job autofill, a networking tracker and AI mock interviews.",
      },
    },
    {
      label: "Score",
      otto: OTTO_SIDE.score,
      them: { answer: "An ATS score", detail: "Premium adds an ATS score and keyword analyzer." },
    },
    {
      label: "Free plan",
      otto: OTTO_SIDE.free,
      them: {
        answer: "Basic, with limits",
        detail:
          "The Chrome extension, recruiter search and guides, with limited job tracking, autofill, resume builder and skill gap analysis, and basic LinkedIn and resume analysis.",
      },
    },
    {
      label: "Paid plans",
      otto: OTTO_SIDE.paid,
      them: {
        answer: "Premium: $23.99 a month",
        detail:
          "Or $8.99 a week, $54.99 every 3 months or $172.99 a year. Premium Plus, with AI mock interviews, is $44.99 a month.",
      },
    },
  ],
  strengths: [
    "A LinkedIn optimizer and an AI LinkedIn post writer.",
    "AI mock interviews with interview analysis on Premium Plus.",
    "A networking tracker alongside the job tracker.",
    "Weekly billing at $8.99 for a short search, or $172.99 a year, about $14.41 a month.",
  ],
  differences: [
    {
      title: "A lower price month to month",
      text: `Otto Pro is ${proMonthly} a month. Careerflow Premium is $23.99 a month.`,
    },
  ],
  extras: [SHOWN_SCORE, EMPLOYER_JOBS, FREE_PDFS],
  pickThem: "you want LinkedIn tools, a networking tracker or AI mock interviews in one place.",
  pickOtto:
    "you want a lower price month to month, open jobs ranked for your resume, and a match score that shows every point.",
  sources: [
    { label: "Careerflow home page, with plans and prices", url: "https://www.careerflow.ai/" },
  ],
  checked: "2026-12-10",
} as const satisfies Competitor;

const flowcv = {
  slug: "flowcv",
  name: "FlowCV",
  site: "https://flowcv.com/",
  summary:
    "FlowCV is an online resume builder with a free plan (1 resume and 1 cover letter, unlimited PDF downloads) and a Pro plan at $60 billed yearly, about $5 a month.",
  rows: [
    {
      label: "What it is",
      otto: OTTO_SIDE.what,
      them: { answer: "A resume builder", detail: "With templates, PDF export and cover letters." },
    },
    {
      label: "Free plan",
      otto: OTTO_SIDE.free,
      them: {
        answer: "Yes, 1 resume",
        detail:
          "And 1 cover letter, with unlimited PDF downloads, every template and no watermark.",
      },
    },
    {
      label: "Paid plans",
      otto: OTTO_SIDE.paid,
      them: {
        answer: "Pro: $5 a month",
        detail:
          "Billed yearly at $60. Adds unlimited resumes and cover letters, a job tracker and AI writing tools.",
      },
    },
  ],
  strengths: [
    "A free plan with unlimited PDF downloads, every template and no watermark.",
    "Pro at $60 a year, about $5 a month.",
    "A job tracker and AI writing tools on Pro.",
  ],
  differences: [
    {
      title: "Jobs found for you",
      text: `FlowCV's Pro plan lists a job tracker for the jobs you find. Otto also finds open jobs every day and matches them to your resume: your ${FREE_JOB_MATCHES} closest on Free, every match on Pro.`,
    },
    {
      title: "Applications filled in",
      text: "On Pro, Otto for Chrome fills in the application from your resume on the job's own form, and you check it and press Submit. FlowCV's pricing page doesn't list form filling.",
    },
  ],
  extras: [SHOWN_SCORE, EMPLOYER_JOBS],
  pickThem: "you mainly want a low-cost resume builder and will find and fill in jobs yourself.",
  pickOtto:
    "you want jobs matched to your resume every day and applications filled in for you to check.",
  sources: [
    { label: "FlowCV pricing", url: "https://flowcv.com/pricing" },
    { label: "FlowCV home page", url: "https://flowcv.com/" },
  ],
  checked: "2026-12-17",
  search: {
    title: "FlowCV free plan and pricing, compared with Otto Sensei",
    description:
      "Is FlowCV free? Yes: 1 resume and 1 cover letter, with unlimited PDFs. Pro is $5 a month, billed yearly. Otto Sensei adds jobs matched to your resume.",
  },
} as const satisfies Competitor;

const reactiveResume = {
  slug: "reactive-resume",
  name: "Reactive Resume",
  site: "https://rxresu.me/",
  summary:
    "Reactive Resume is a free, open-source resume builder under the MIT License, with no paid tier. You can host it yourself, and its AI features use your own key from an AI provider.",
  rows: [
    {
      label: "What it is",
      otto: OTTO_SIDE.what,
      them: {
        answer: "An open-source resume builder",
        detail: "Free, under the MIT License, and you can host it yourself.",
      },
    },
    {
      label: "Free plan",
      otto: OTTO_SIDE.free,
      them: {
        answer: "Free, no paid tier",
        detail: "18 templates, with PDF, Word, Markdown and JSON export.",
      },
    },
    {
      label: "Paid plans",
      otto: OTTO_SIDE.paid,
      them: {
        answer: "No paid plans",
        detail:
          "Its AI features use your own key from a provider such as OpenAI or Anthropic, paid to that provider.",
      },
    },
  ],
  strengths: [
    "Free, with no paid tier.",
    "Open source under the MIT License, so you can host it yourself.",
    "Exports to PDF, Word, Markdown and JSON.",
  ],
  differences: [
    {
      title: "AI help without your own key",
      text: `Reactive Resume's AI needs your own key from an AI provider. Otto's AI help comes with the plan: ${fixes} line fixes a month on Free, more on Pro.`,
    },
    {
      title: "Jobs found for you",
      text: "Otto finds open jobs every day and matches them to your resume. Reactive Resume's home page doesn't list job matching.",
    },
  ],
  extras: [EMPLOYER_JOBS, SHOWN_SCORE],
  pickThem:
    "you want a free, open-source builder you can host yourself, and you're happy to bring your own AI key.",
  pickOtto: "you want AI help without managing keys, and jobs matched to your resume every day.",
  sources: [{ label: "Reactive Resume home page", url: "https://rxresu.me/" }],
  checked: "2026-12-17",
  search: {
    title: "Reactive Resume alternative: Otto Sensei compared",
    description:
      "Reactive Resume is free and open source, with AI on your own key. Otto Sensei includes AI help in its plans and matches open jobs to your resume daily.",
  },
} as const satisfies Competitor;

const LIST = [
  jobscan,
  rezi,
  kickresume,
  resumeio,
  enhancv,
  novoresume,
  zety,
  teal,
  canva,
  simplify,
  huntr,
  jobright,
  lazyapply,
  careerflow,
  flowcv,
  reactiveResume,
] as const;

export const COMPETITORS: readonly Competitor[] = LIST;

type Entry = (typeof LIST)[number];
export type CompetitorSlug = Entry["slug"];

// A translated page shows the table, the reasons and the sources; the summary, strengths and picks feed only llms-full.txt,
// which stays English, and search is English-only wording that translated pages drop.
type CompareFixed =
  | "slug"
  | "name"
  | "site"
  | "url"
  | "checked"
  | "monthly"
  | "summary"
  | "strengths"
  | "pickThem"
  | "pickOtto"
  | "search";

export type CompetitorWords<S extends CompetitorSlug> = Words<
  Extract<Entry, { slug: S }>,
  CompareFixed
>;

export type CompareTranslation = { readonly [S in CompetitorSlug]: CompetitorWords<S> };

// What a translation fills in: Otto's own numbers and prices, already in its language.
export type CompareValues = {
  // US dollars as the language writes them: v.usd(29).
  usd: (amount: number) => string;
  number: (value: number) => string;
  // A long date as the language writes it, from "2026-06-18".
  date: (day: string) => string;
  // The form for the count, with {count} in it: v.plural({ one: "{count} resume", other: "{count} resumes" }, 1).
  plural: (forms: PluralForms, count: number) => string;
  freeFormats: string;
  systemCount: string;
  fixes: string;
  freeJobMatches: string;
  freeResumes: number;
  freeApplications: number;
  proApplications: string;
  proMonthly: string;
  proWeek: string;
  proThreeMonths: string;
  templateCount: string;
  freeTemplateCount: string;
  reziPro: string;
};

export function compareValues(format: Format): CompareValues {
  const usd = (amount: number) =>
    format.currency(amount, "USD", { trailingZeroDisplay: "stripIfInteger" });
  const list = FREE_TEMPLATES.map((id) => TEMPLATE_INFO[id].name);
  return {
    usd,
    number: (value) => format.number(value),
    date: (day) =>
      format.date(new Date(`${day}T00:00:00Z`), { dateStyle: "long", timeZone: "UTC" }),
    plural: (forms, count) => format.plural(forms, count),
    freeFormats: format.list(list, { type: "conjunction" }),
    systemCount: format.number(systemCount),
    fixes: format.number(fixes),
    freeJobMatches: format.number(FREE_JOB_MATCHES),
    freeResumes: resumeLimit("free"),
    freeApplications: applicationLimit("free"),
    proApplications: format.number(applicationLimit("pro")),
    proMonthly: usd(PRICES_USD.pro.month),
    proWeek: usd(PRICES_USD.pro.week),
    proThreeMonths: usd(PRICES_USD.pro["3month"]),
    templateCount: format.number(TEMPLATE_IDS.length),
    freeTemplateCount: format.number(FREE_TEMPLATES.length),
    reziPro: usd(REZI_PRO_USD),
  };
}

// Newest first, so the index and the full text name the latest check.
export const COMPETITORS_CHECKED = COMPETITORS.map((competitor) => competitor.checked)
  .sort()
  .at(-1)!;

export function competitorBySlug(slug: string): Competitor | undefined {
  return COMPETITORS.find((competitor) => competitor.slug === slug);
}

export function compareTitle(competitor: Pick<Competitor, "name">): string {
  return `Otto Sensei vs ${competitor.name}`;
}

export type Choice = { name: string; clause: string };

export function choices(competitor: Competitor): readonly [Choice, Choice] {
  return [
    { name: BRAND.shortName, clause: competitor.pickOtto },
    { name: competitor.name, clause: competitor.pickThem },
  ];
}

export function ottoReasons(competitor: Competitor): readonly CompareNote[] {
  return [...competitor.differences, ...competitor.extras];
}

export function bothHaveFreePlans(competitor: Competitor): boolean {
  return competitor.rows.some((row) => row.label === "Free plan");
}
