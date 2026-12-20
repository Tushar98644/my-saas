import about from "./about";
import account from "./account";
import accountMenu from "./account-menu";
import aiResumeCheck from "./ai-resume-check";
import api from "./api";
import app from "./app";
import applications from "./applications";
import ats from "./ats";
import blog from "./blog";
import board from "./board";
import boardFrame from "./board-frame";
import boardSignIn from "./board-sign-in";
import boardTools from "./board-tools";
import boardExtension from "./board-extension";
import boardPricing from "./board-pricing";
import boardSalaries from "./board-salaries";
import boardCity from "./board-city";
import boardCompanies from "./board-companies";
import boardCompany from "./board-company";
import boardMap from "./board-map";
import boardMeta from "./board-meta";
import bulletChecker from "./bullet-checker";
import common from "./common";
import compare from "./compare";
import dashboard from "./dashboard";
import emails from "./emails";
import fileChecks from "./file-checks";
import formats from "./formats";
import freeTools from "./free-tools";
import hiringReport from "./hiring-report";
import hiringSignals from "./hiring-signals";
import home from "./home";
import homeClose from "./home-close";
import interviewEmail from "./interview-email";
import jobForm from "./job-form";
import jobMatch from "./job-match";
import jobLists from "./job-lists";
import jobPages from "./job-pages";
import jobPostChecker from "./job-post-checker";
import jobs from "./jobs";
import jobsShared from "./jobs-shared";
import legal from "./legal";
import letters from "./letters";
import lint from "./lint";
import login from "./login";
import matchCheck from "./match-check";
import matchReasons from "./match-reasons";
import noticePeriod from "./notice-period";
import onboarding from "./onboarding";
import otto from "./otto";
import pricing from "./pricing";
import product from "./product";
import promo from "./promo";
import resumeChecker from "./resume-checker";
import resumeExamples from "./resume-examples";
import resignationLetter from "./resignation-letter";
import resumeTemplates from "./resume-templates";
import salaryCalculator from "./salary-calculator";
import scamCheck from "./scam-check";
import seo from "./seo";
import signIn from "./sign-in";
import site from "./site";
import students from "./students";
import studio from "./studio";
import studioDownload from "./studio-download";
import studioEditor from "./studio-editor";
import studioSections from "./studio-sections";
import studioTailor from "./studio-tailor";
import ui from "./ui";
import upgrade from "./upgrade";
import workProfile from "./work-profile";

// The source of truth: every other locale is checked against these, key by key.
const en = {
  about,
  account,
  accountMenu,
  aiResumeCheck,
  api,
  app,
  applications,
  ats,
  blog,
  board,
  boardFrame,
  boardSignIn,
  boardTools,
  boardExtension,
  boardPricing,
  boardSalaries,
  boardCity,
  boardCompanies,
  boardCompany,
  boardMap,
  boardMeta,
  bulletChecker,
  common,
  compare,
  dashboard,
  emails,
  fileChecks,
  formats,
  freeTools,
  hiringReport,
  hiringSignals,
  home,
  homeClose,
  interviewEmail,
  jobForm,
  jobMatch,
  jobLists,
  jobPages,
  jobPostChecker,
  jobs,
  jobsShared,
  legal,
  letters,
  lint,
  login,
  matchCheck,
  matchReasons,
  noticePeriod,
  onboarding,
  otto,
  pricing,
  product,
  promo,
  resumeChecker,
  resumeExamples,
  resignationLetter,
  resumeTemplates,
  salaryCalculator,
  scamCheck,
  seo,
  signIn,
  site,
  students,
  studio,
  studioDownload,
  studioEditor,
  studioSections,
  studioTailor,
  ui,
  upgrade,
  workProfile,
} as const;

export default en;
