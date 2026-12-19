import { PLANS, TRACKER_LIMITS } from "@/config/plans";
import { SEO_PATHS, atsPath, blogPath } from "../../paths";
import { BLOG_AUTHOR } from "../author";
import type { BlogArticle } from "../types";

const UW_STATUSES = "https://www.washington.edu/jobs/after-applying/";
const UW_MADISON_VIEW =
  "https://hr.wisc.edu/hr-guides/for-hr-professionals/candidate-view-by-job-application-status/";
const UW_PROCESS =
  "https://hr.uw.edu/talent/hiring-process/workday-recruiting-job-aids/job-application-business-process/";
const WORKDAY_CANDIDATE_PROFILE = "https://blog.workday.com/en-us/workday-candidate-profile.html";

export const workdayApplicationStatus: BlogArticle = {
  slug: "workday-application-status",
  title: "Workday Application Status Meanings, Decoded",
  crumb: "Workday status meanings",
  description:
    "What Workday statuses like Submitted, In Process and No Longer Under Consideration mean, with employer sources, and what to do while you wait at each one.",
  topic: "Applications",
  published: "2026-12-09",
  updated: "2026-12-09",
  author: BLOG_AUTHOR,
  lead: "A Workday status shows where your application sits in one employer's process. It rarely tells you a decision, and each employer picks the words you see. Here's how to read them, with two employers' own guides side by side.",
  top: {
    kind: "checklist",
    title: "Read your status in 30 seconds",
    intro:
      "The words vary by employer, so match yours to the closest line. The full table and the sources are below.",
    items: [
      "Submitted or Received: it arrived. Nobody has moved it yet. Wait.",
      "In Process, In Progress or Under Review: it's somewhere in the employer's steps, before or after an interview. Wait about two weeks, then follow up once.",
      "Under Consideration or Sent to the hiring team: it got past the first screen. Keep an eye on your email and your Candidate Home tasks.",
      "Interview, Assessment or Offer: a person has acted on it. Check your email and any task the site asks you to finish.",
      "Not Selected, No Longer Under Consideration, Completed or Process Complete: this job is closed for you. Apply to other roles there if they fit.",
      "Withdrawn or Withdrew: you, or someone on your behalf, pulled the application.",
      "Missing or blank: the job may have been canceled or taken down. Look in the Inactive tab before you assume anything.",
    ],
  },
  sections: [
    {
      id: "short-answer",
      title: "The short answer: same software, different words",
      blocks: [
        {
          type: "p",
          text: "Workday is software that each employer sets up its own way. Each one decides which steps a job goes through and what label you see at each step. So “In Process” at one company and “In Progress” at another can mean the same thing, and one label can cover several steps.",
        },
        {
          type: "p",
          text: "Two public universities that hire through Workday publish what their applicants see. Put side by side, they show how much the words differ:",
        },
        {
          type: "table",
          caption: "What applicants see at two employers that use Workday",
          head: ["Where you are", "University of Washington", "University of Wisconsin–Madison"],
          rows: [
            [
              "Just applied",
              "In Progress (HR is checking minimum qualifications)",
              "Submitted (the Review stage)",
            ],
            [
              "Past the first check",
              "Sent to dept (the hiring manager has it)",
              "In Progress (any later active stage, interviews included)",
            ],
            ["Turned down", "Not selected", "Completed, moved to the Inactive tab"],
            ["Job canceled", "Recruitment Canceled", "Completed, moved to the Inactive tab"],
            ["You pulled out", "Withdrew", "Withdrew"],
          ],
        },
        {
          type: "p",
          text: `Sources: the [University of Washington's after-applying page](${UW_STATUSES}) and [UW–Madison's guide to what candidates see](${UW_MADISON_VIEW}). Notice that “In Progress” means “just arrived” at one and “past the first check” at the other.`,
        },
      ],
    },
    {
      id: "status-decoder",
      title: "Workday status meanings, one by one",
      blocks: [
        {
          type: "p",
          text: "These are the labels people ask about most. “Usually” is doing real work in this table: your employer's setup decides the exact meaning.",
        },
        {
          type: "table",
          caption: "Common Workday statuses and what to do",
          head: ["Status", "What it usually means", "What to do now"],
          rows: [
            [
              "Submitted, Application Received",
              "Your application arrived and is waiting for the first review.",
              "Nothing yet. Finish any task the site lists in Candidate Home.",
            ],
            [
              "In Process, In Progress",
              "You're in an active step. At some employers that's the first screen; at others it covers everything up to an offer.",
              "Wait. If two weeks pass with no news, send one short follow-up.",
            ],
            [
              "Under Review",
              "Someone is checking applications for this job, often against the minimum qualifications.",
              "Wait. Make sure your phone and email on the account are right.",
            ],
            [
              "Under Consideration, Sent to dept",
              "You passed the first screen and the hiring team can see your application.",
              "Prepare: reread the post and your resume, and keep your phone on.",
            ],
            [
              "Interview, Screen, Assessment",
              "A person has moved you to that step. Interviews are often scheduled by email, outside Workday.",
              "Check your inbox and spam folder, and any task in Candidate Home.",
            ],
            [
              "Offer, Background Check, Ready for Hire",
              "You're at the end of the process.",
              "Watch for the offer or forms, and reply quickly.",
            ],
            [
              "Not Selected, No Longer Under Consideration",
              "You're out for this job. It can happen at any step.",
              "Move on, and apply to other roles there that fit.",
            ],
            [
              "Completed, Process Complete",
              "The process ended for you: declined, or the job closed or was canceled.",
              "Treat it as closed unless an email says otherwise.",
            ],
            [
              "Withdrawn, Withdrew",
              "The application was pulled, usually by you.",
              "If you didn't do this, contact the recruiter.",
            ],
            [
              "Blank or missing",
              "The job was likely closed, canceled or taken down.",
              "Check the Inactive tab, then treat it as closed.",
            ],
          ],
        },
        {
          type: "note",
          text: "Large employers often publish a short status guide for applicants, like the two above. Search the company name plus “application status” before you guess.",
        },
      ],
    },
    {
      id: "in-process-after-interview",
      title: "“In Process” before an interview vs after one",
      blocks: [
        {
          type: "p",
          text: "**Before an interview,** “In Process” usually means your application is in the pile being screened. Nothing has been decided.",
        },
        {
          type: "p",
          text: `**After an interview,** the same label often stays put while the team interviews other people, checks references or gets approval for an offer. At UW–Madison, for example, every active stage after the first review shows applicants the same “In Progress” ([source](${UW_MADISON_VIEW})). An interview, a reference check and an offer being drafted all look identical from your side.`,
        },
        {
          type: "p",
          text: "So after an interview, the email from the recruiter tells you more than the portal does. If they gave you a date to hear back, wait until the day after it, then follow up once.",
        },
      ],
    },
    {
      id: "why-it-sits-still",
      title: "Why a status can sit still for weeks",
      blocks: [
        {
          type: "ul",
          items: [
            "**A person moves it, not a timer.** The label changes when a recruiter moves you to the next stage. If they haven't opened the job this week, nothing changes.",
            `**A change doesn't always send you a message.** UW–Madison's guide tells its own staff that changing an applicant's status, even to turn them down or close the job, sends the applicant nothing unless they write a message ([source](${UW_MADISON_VIEW})).`,
            "**The job stays open while they collect applicants.** Many teams wait for a batch before they read any, so early applicants can sit the longest.",
            `**The leftovers get closed at the end.** At the University of Washington, applicants still waiting in the first two stages are declined automatically a week after someone reaches Ready for hire ([source](${UW_PROCESS})). That's one reason a “Not selected” can arrive weeks after you applied.`,
          ],
        },
      ],
    },
    {
      id: "process-complete",
      title: "What “Process Complete” or “Completed” means",
      blocks: [
        {
          type: "p",
          text: "It usually means the process is over for you. At UW–Madison, “Completed” covers every way an application can end except withdrawing: you were turned down, or the job was canceled. It also moves the job to your Inactive tab.",
        },
        {
          type: "p",
          text: "If an email came with it, read that first: “we've decided to move forward with other candidates” is a no for this job, while “this position has been canceled” means nobody got it. Neither one stops you from applying to the same company again.",
        },
      ],
    },
    {
      id: "what-to-do-when",
      title: "What to do on day 7, 14 and 30",
      blocks: [
        {
          type: "ol",
          items: [
            "**Day 7:** do nothing about this job. Make sure you finished every task in Candidate Home, such as forms or an assessment. Keep applying elsewhere.",
            "**Day 14:** if the status hasn't moved and you can find a recruiter or hiring manager, send one short note with the job title and the requisition number (often shown as R-something in Candidate Home or the posting).",
            "**Day 30:** treat it as a no in your own planning, even if the portal still says In Process. If they come back to you, good news is still good news.",
          ],
        },
      ],
    },
    {
      id: "find-the-recruiter",
      title: "How to find the recruiter for a Workday job",
      blocks: [
        {
          type: "ul",
          items: [
            "**Read the posting again.** Some list a recruiter name or a team inbox near the bottom.",
            "**Search LinkedIn** for the company name plus “recruiter” or “talent acquisition”, and look for someone who hires for that team or location.",
            "**Check the emails you already got.** The “thanks for applying” email sometimes comes from a named person or a reply-to address.",
            "**Keep it short.** Say which job, give the requisition number, add one line on why you fit, and ask if there's an update. One message, not a series.",
          ],
        },
      ],
    },
    {
      id: "keep-one-list",
      title: "Every employer is a separate Workday site, so keep one list",
      blocks: [
        {
          type: "p",
          text: `Each employer runs its own Workday career site, and you usually sign in to each one on its own. There's no single page in Workday that lists every job you've applied to across companies. Workday has announced a reusable [Candidate Profile](${WORKDAY_CANDIDATE_PROFILE}) that it expects in early 2027, but even then you'll still apply on each employer's own site.`,
        },
        {
          type: "p",
          text: `So keep your own list: company, job, requisition number, the date you applied and the date to follow up. Our [free Google Sheets job tracker template](${blogPath("job-application-tracker-google-sheets")}) has those columns ready, and the [Workday guide](${atsPath("workday")}) covers what Workday's own docs say about reading your resume.`,
        },
        {
          type: "p",
          text: `Or let Otto keep it. The [job application tracker](${SEO_PATHS.applicationTracker}) tracks up to ${TRACKER_LIMITS.free.toLocaleString("en-US")} applications with a follow-up reminder for each, on a free account. ${PLANS.pro.name} turns on Fill with Otto in Otto for Chrome, which fills Workday and Greenhouse forms from your resume for you to check and submit yourself ([see plans](/pricing)).`,
        },
      ],
    },
    {
      id: "fast-rejections",
      title: "Turned down within minutes?",
      blocks: [
        {
          type: "p",
          text: `A “Not Selected” that arrives right after you apply usually comes from a rule on your form answers, not a person reading your resume. [Workday's docs](https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/prospect-and-candidate-management/uwd1485375819245.html?toc=3.3.1.7) say employers can set rules that turn applicants down automatically, such as anyone not allowed to work in the job's country. Read [why instant rejections happen](${blogPath("instant-rejection-knockout-questions")}) before your next application.`,
        },
        {
          type: "tool",
          tool: "resumeChecker",
          text: "If Workday filled your form with the wrong jobs or dates, check your file in the free resume checker. It shows the text hiring software pulls from your resume, so you can see what went wrong.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "What does “In Process” mean on Workday?",
      answer:
        "It means your application is in an active step of the employer's process. Depending on how the employer set up Workday, that can be the first screen or any step up to an offer, so it isn't a yes or a no.",
    },
    {
      question: "Can I see if someone opened my Workday application?",
      answer:
        "No. Candidate Home shows a status, not who looked at your application or when. A status change is the only sign you get, and some employers only change it at the end.",
    },
    {
      question: "Does a status change mean I've been rejected?",
      answer:
        "Not on its own. A move from Submitted to In Process usually means you moved forward. Labels like Not Selected, No Longer Under Consideration or Completed are the ones that mean the job is closed for you.",
    },
    {
      question: "How long does a Workday application stay In Process?",
      answer:
        "There's no set time. It depends on how many people applied and how fast the team works. If two weeks pass without news, follow up once, and keep applying elsewhere in the meantime.",
    },
    {
      question: "Why did my application move to the Inactive tab?",
      answer:
        "At employers that use Workday's standard view, a job moves to Inactive when your application ends: you were turned down, you withdrew, or the job was canceled.",
    },
    {
      question: "Will Workday email me when my status changes?",
      answer:
        "Not always. At least one employer's guide tells its staff that a status change sends the applicant nothing unless they write a message, so check the portal now and then.",
    },
  ],
  tools: ["resumeChecker", "jobMatch"],
  related: [
    "instant-rejection-knockout-questions",
    "workday-resume-autofill-not-working",
    "job-application-tracker-google-sheets",
  ],
};
