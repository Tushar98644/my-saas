// Brazilian Portuguese: one line per translated article (docs/blog-translation.md). The registry, ../../translations.ts, loads this list.
import type { BlogArticle } from "../../types";
import canAtsReadPdf from "./can-ats-read-pdf";
import entryLevelJobsRequiringExperience from "./entry-level-jobs-requiring-experience";
import followUpEmailAfterApplying from "./follow-up-email-after-applying";
import greenhouseIcimsTaleoApplicationStatus from "./greenhouse-icims-taleo-application-status";
import howToFindStartupJobs from "./how-to-find-startup-jobs";
import howToGetAJobAtAYcStartup from "./how-to-get-a-job-at-a-yc-startup";
import howToGetPastAts from "./how-to-get-past-ats";
import instantRejectionKnockoutQuestions from "./instant-rejection-knockout-questions";
import isItAGhostJob from "./is-it-a-ghost-job";
import jobApplicationTrackerGoogleSheets from "./job-application-tracker-google-sheets";
import quantifyResumeWithoutNumbers from "./quantify-resume-without-numbers";
import questionsToAskAStartupBeforeJoining from "./questions-to-ask-a-startup-before-joining";
import resumeForAiScreening from "./resume-for-ai-screening";
import startupVsBigCompany from "./startup-vs-big-company";
import swipeJobApps from "./swipe-job-apps";
import tailorResumeWithChatgpt from "./tailor-resume-with-chatgpt";
import tellMeAboutYourself from "./tell-me-about-yourself";
import whyAmINotGettingInterviews from "./why-am-i-not-getting-interviews";
import workdayApplicationStatus from "./workday-application-status";
import workdayResumeAutofillNotWorking from "./workday-resume-autofill-not-working";
import xyzResumeFormula from "./xyz-resume-formula";

export default [
  swipeJobApps,
  canAtsReadPdf,
  entryLevelJobsRequiringExperience,
  followUpEmailAfterApplying,
  greenhouseIcimsTaleoApplicationStatus,
  howToFindStartupJobs,
  howToGetAJobAtAYcStartup,
  howToGetPastAts,
  instantRejectionKnockoutQuestions,
  isItAGhostJob,
  jobApplicationTrackerGoogleSheets,
  quantifyResumeWithoutNumbers,
  questionsToAskAStartupBeforeJoining,
  resumeForAiScreening,
  startupVsBigCompany,
  tailorResumeWithChatgpt,
  tellMeAboutYourself,
  whyAmINotGettingInterviews,
  workdayApplicationStatus,
  workdayResumeAutofillNotWorking,
  xyzResumeFormula,
] satisfies readonly BlogArticle[];
