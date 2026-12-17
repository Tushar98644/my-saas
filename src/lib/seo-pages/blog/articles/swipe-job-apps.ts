import { FREE_JOB_MATCHES } from "@/config/plans";
import { planPrice } from "@/lib/billing/prices";
import { ROUTES } from "@/components/site/routes";
import { blogPath } from "../../paths";
import { BLOG_AUTHOR } from "../author";
import type { BlogArticle } from "../types";

// Each app's own page, read 2026-12-17. Prices change; the article says when they were read.
const SORCE_APP = "https://apps.apple.com/us/app/sorce-ai-job-search/id6504584959";
const SORCE_YC = "https://www.ycombinator.com/companies/sorce";
const IRIS_SITE = "https://irisjobs.live";
const IRIS_APP = "https://apps.apple.com/app/id6761863089";
const JOBSWIPE_APP = "https://apps.apple.com/us/app/-/id949875493";

const PRO = planPrice("pro", "month");

export const swipeJobApps: BlogArticle = {
  slug: "swipe-job-apps",
  title: "Tinder for Jobs: Swipe Job Apps Compared (2026)",
  crumb: "Swipe job apps",
  description:
    "Swipe job apps compared: Sorce, Iris, JobSwipe and Otto Sensei. Which ones apply for you, which only save the job, and what each one costs in 2026.",
  topic: "Job search",
  published: "2026-12-17",
  updated: "2026-12-17",
  author: BLOG_AUTHOR,
  lead: "Yes, there are job apps that work like Tinder: you see one job at a time and swipe right or left. The big difference between them is what a right swipe does. In Sorce and Iris, a right swipe sends an application for you. In JobSwipe and Otto Sensei, it saves the job, and you apply yourself. Here is how the four compare, with prices as listed on December 17, 2026.",
  top: {
    kind: "checklist",
    title: "Pick one in 30 seconds",
    intro: "Answer these, then jump to the app that fits.",
    items: [
      "Want an app to send applications for you? Look at Sorce (iPhone) or Iris (iPhone, Android, web).",
      "Want a free shortlist and to apply yourself? JobSwipe (iPhone).",
      "Want jobs matched to your resume every day, saved with a swipe, and applied by you? Otto Sensei (any browser).",
      "Not sure? Start with an app that saves, not one that sends, so nothing goes out you haven't read.",
    ],
  },
  sections: [
    {
      id: "compared",
      title: "The four apps side by side",
      blocks: [
        {
          type: "table",
          caption: "What a right swipe does in each app, from each app's own page (read December 17, 2026)",
          head: ["App", "Where", "Right swipe", "Price"],
          rows: [
            [
              `[Sorce](${SORCE_APP})`,
              "iPhone",
              "Its AI applies on the company's website",
              "Free to download; in-app passes, such as $14.99 a week or $39.99 a month",
            ],
            [
              `[Iris](${IRIS_SITE})`,
              "iPhone, Android, web",
              "Its AI fills in and submits the application",
              "Starts free; a $9.99 trial plan covers 30 applications every 14 days",
            ],
            [
              `[JobSwipe](${JOBSWIPE_APP})`,
              "iPhone",
              "Shortlists the job",
              "Free, with no in-app purchases listed",
            ],
            [
              `[Otto Sensei](${ROUTES.home})`,
              "Web browser, plus a Chrome extension",
              "Saves the job; you apply yourself",
              `Free: ${FREE_JOB_MATCHES} matched jobs a day. Pro: ${PRO} a month`,
            ],
          ],
        },
        {
          type: "p",
          text: "Prices in apps change often, and the App Store lists every in-app purchase without always saying which plan it belongs to. Check the price inside the app before you pay.",
        },
      ],
    },
    {
      id: "apply-or-save",
      title: "Swipe to apply, or swipe to save?",
      blocks: [
        {
          type: "p",
          text: "This is the choice that matters. A swipe-to-apply app turns one gesture into a sent application. That is fast, and it is the main promise of Sorce and Iris. The cost is control: you don't see the form, the screening questions or the answers before they go out.",
        },
        {
          type: "p",
          text: "A swipe-to-save app only builds a list. You still open each job and apply, but you choose what goes in the form. That matters most on forms with knockout questions, such as work authorization, years of experience or a required license. One wrong answer there can end the application before a person reads it ([how knockout questions work](" +
            blogPath("instant-rejection-knockout-questions") +
            ")).",
        },
        {
          type: "ul",
          items: [
            "**Pick swipe to apply** if you are applying to many similar roles, your answers rarely change, and speed matters more than each application.",
            "**Pick swipe to save** if you are applying to fewer, better-fitting roles, the forms ask different questions, or you want to tailor your resume for each one.",
          ],
        },
      ],
    },
    {
      id: "sorce",
      title: "Sorce: swipe right and an AI applies",
      blocks: [
        {
          type: "p",
          text: `Sorce is an iPhone app from a Y Combinator company. Its YC page says that when you swipe right, its AI agent applies on your behalf on the company's website ([Y Combinator](${SORCE_YC})). The app is free to download. The App Store lists in-app purchases that include a one-week pass at $14.99, a one-month pass at $39.99 and packs of credits ([App Store](${SORCE_APP})).`,
        },
        {
          type: "p",
          text: "It suits people who want volume and are comfortable letting software answer forms for them. If you're on Android or want to use a laptop, it isn't an option today.",
        },
      ],
    },
    {
      id: "iris",
      title: "Iris: the same idea on more devices",
      blocks: [
        {
          type: "p",
          text: `Iris calls itself "the Tinder for jobs with an AI that applies". A right swipe has its AI fill in and submit the application. It runs on iPhone, Android and the web, starts free with no card, and lists a $9.99 trial plan with 30 applications every 14 days ([Iris](${IRIS_SITE})). The App Store shows higher monthly and quarterly plans as well, up to $59.99 a month ([App Store](${IRIS_APP})).`,
        },
      ],
    },
    {
      id: "jobswipe",
      title: "JobSwipe: a free shortlist",
      blocks: [
        {
          type: "p",
          text: `JobSwipe is the simplest of the four: swipe right to shortlist a job, left to delete it. It covers part-time, full-time, student, graduate, remote and entry-level jobs, and the App Store lists it as free with no in-app purchases ([App Store](${JOBSWIPE_APP})). It doesn't apply for you, so you still go to each job's own page.`,
        },
      ],
    },
    {
      id: "otto-sensei",
      title: "Otto Sensei: swipe jobs matched to your resume",
      blocks: [
        {
          type: "p",
          text: "Otto Sensei is ours, so read this part knowing that. Otto reads open jobs from companies' career pages and public job feeds every day and matches them to your resume. On the Jobs page they come as a deck of cards, one at a time:",
        },
        {
          type: "ul",
          items: [
            "**Swipe right** to save a job. Each card also asks what you like about the job: the role, the company, the place or the skills you share with it.",
            "**Swipe left** to pass. Otto asks why (the role, the level, the place, the skills or something else). After three passes for the same level, place or kind of role in 60 days, Otto leaves those jobs out of your matches. It never leaves out your own level or the role you asked for.",
            "**Apply yourself.** Otto never presses Submit. On Pro, the Chrome extension fills in the application from your resume on the job's own form, and you check it and send it.",
          ],
        },
        {
          type: "p",
          text: `It works in a browser, so there's nothing to install to try it. Free shows ${FREE_JOB_MATCHES} matched jobs a day. Pro is ${PRO} a month and shows every match, with filters, tailoring for each job and the extension's form filling ([pricing](${ROUTES.pricing})).`,
        },
        { type: "tool", tool: "jobMatch" },
      ],
    },
    {
      id: "tips",
      title: "How to get the most out of any swipe job app",
      blocks: [
        {
          type: "ol",
          items: [
            "**Keep your resume current before you start.** Every app here matches or applies from it, so an old resume means worse matches and worse applications.",
            "**Swipe in one short session a day.** Ten careful swipes beat a hundred quick ones, because each right swipe is either an application or a job you have to follow up on.",
            "**Pass with a reason when the app asks.** It is how the deck learns what you don't want.",
            "**Open the saved jobs the same day.** Posts close without warning, and a saved job you never open is one you never applied to.",
            "**Track what you sent.** Note the company, the role, the date and the resume version, so a recruiter's call doesn't catch you guessing.",
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: "Is there a Tinder for jobs?",
      answer:
        "Yes. Sorce, Iris, JobSwipe and Otto Sensei all show one job at a time and let you swipe right or left. Sorce and Iris apply for you on a right swipe; JobSwipe and Otto Sensei save the job and you apply yourself.",
    },
    {
      question: "Which swipe job app is free?",
      answer: `JobSwipe is listed as free with no in-app purchases. Otto Sensei is free for ${FREE_JOB_MATCHES} matched jobs a day. Sorce and Iris can be downloaded free, but applying at volume needs a paid pass or plan.`,
    },
    {
      question: "Is it safe to let an app apply to jobs for me?",
      answer:
        "It's a trade: you save time but don't see the answers that go out. Screening questions about work authorization, experience or licenses can reject you in seconds, so check how the app answers them before you let it apply.",
    },
    {
      question: "Do swipe job apps work on Android?",
      answer:
        "Iris lists iPhone, Android and the web. Otto Sensei runs in any browser. Sorce and JobSwipe are listed in Apple's App Store.",
    },
  ],
  tools: ["jobMatch", "resumeChecker"],
  related: ["how-to-get-past-ats", "instant-rejection-knockout-questions", "why-am-i-not-getting-interviews"],
};
