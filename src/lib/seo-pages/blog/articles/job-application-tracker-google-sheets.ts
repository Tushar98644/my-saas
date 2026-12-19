import { TRACKER_LIMITS } from "@/config/plans";
import { SEO_PATHS, blogPath } from "../../paths";
import { BLOG_AUTHOR } from "../author";
import type { BlogArticle } from "../types";

const SHEETS_DROPDOWN = "https://support.google.com/docs/answer/186103";
const SHEETS_COLORS = "https://support.google.com/docs/answer/78413";
const WASHINGTON_LOG = "https://esd.wa.gov/job-search";
const UK_CLAIMANT_COMMITMENT =
  "https://www.gov.uk/government/publications/universal-credit-and-your-claimant-commitment-quick-guide/universal-credit-and-your-claimant-commitment";

export const jobApplicationTrackerGoogleSheets: BlogArticle = {
  slug: "job-application-tracker-google-sheets",
  title: "Free Job Application Tracker Template for Google Sheets",
  crumb: "Job tracker for Google Sheets",
  description:
    "Build a free job application tracker in Google Sheets or Excel in three minutes: copy the columns, the status list and a formula that sets follow-up dates.",
  topic: "Job search",
  published: "2026-12-09",
  updated: "2026-12-09",
  author: BLOG_AUTHOR,
  lead: "A job search tracker only has to answer three questions: where did I apply, what's the status, and who do I follow up with today? This template does that in one Google Sheet, with a follow-up date that fills itself in. It works in Excel too.",
  top: {
    kind: "template",
    title: "The tracker, in four pieces",
    intro:
      "Copy these into a new sheet. The setup steps below say where each piece goes. No sign-up, no add-ons.",
    parts: [
      {
        label: "Columns",
        hint: "Paste into cell A1, then split into columns",
        text: "Company,Role,Link,Hiring system,Date applied,Resume version,Status,Next step,Follow-up date,Contact,Pay range,Notes",
      },
      {
        label: "Status list",
        hint: "The dropdown for column G",
        text: "Saved, Applied, Screen, Interview, Offer, Rejected, No reply",
      },
      {
        label: "Follow-up formula",
        hint: "Paste into I2, then fill down",
        text: '=IF(E2="","",E2+7)',
      },
      {
        label: "Due-today color rule",
        hint: "Custom formula for A2:L1000",
        text: '=AND($G2="Applied",$I2<>"",$I2<=TODAY())',
      },
    ],
  },
  sections: [
    {
      id: "set-it-up",
      title: "Set it up in three steps",
      blocks: [
        {
          type: "ol",
          items: [
            "**Make the sheet and the header row.** Open [sheets.new](https://sheets.new) to start a blank Google Sheet. Paste the Columns line into A1, then choose Data, then Split text to columns. Freeze the row with View, then Freeze, then 1 row.",
            `**Add the status dropdown.** Select column G from G2 down, choose Insert, then Dropdown, and enter the seven statuses as the options ([Google's steps](${SHEETS_DROPDOWN})).`,
            `**Add the follow-up date and the color.** Paste the formula into I2 and drag it down; format column I as a date with Format, then Number, then Date. Then select A2:L1000, choose Format, then Conditional formatting, pick “Custom formula is” and paste the color rule ([Google's steps](${SHEETS_COLORS})). Rows due for a follow-up now light up.`,
          ],
        },
        {
          type: "note",
          text: "Using Excel? Paste the Columns line into A1 and use Data, then Text to Columns, with comma as the delimiter. The dropdown is Data Validation with a List, and the color rule goes under Conditional Formatting, New Rule, “Use a formula”. The formulas work as written.",
        },
      ],
    },
    {
      id: "columns",
      title: "What each column is for",
      blocks: [
        {
          type: "table",
          caption: "The twelve columns",
          head: ["Column", "What to put in it", "Why it's there"],
          rows: [
            ["Company", "The employer's name", "Sorting, and spotting repeat applications"],
            [
              "Role",
              "The exact job title from the post",
              "Two jobs at one company look alike later",
            ],
            [
              "Link",
              "The job post's address",
              "Posts come down; save a copy of the text in Notes too",
            ],
            [
              "Hiring system",
              "Workday, Greenhouse, Lever and so on (it's often in the apply page's address)",
              "Each one uses different status words and a different login",
            ],
            ["Date applied", "The day you sent it", "The follow-up formula counts from here"],
            [
              "Resume version",
              "The file name you sent, like “Resume-DataAnalyst-v3”",
              "So you prepare from the version they actually read",
            ],
            ["Status", "One of the seven statuses", "One glance shows where everything stands"],
            [
              "Next step",
              "What you'll do next, in a few words",
              "Turns the sheet into a to-do list",
            ],
            [
              "Follow-up date",
              "Filled in by the formula: a week after you applied",
              "So nothing slips",
            ],
            ["Contact", "Recruiter or referrer, with email or LinkedIn", "Who to follow up with"],
            ["Pay range", "The posted range, if any", "Handy when the pay question comes up"],
            ["Notes", "Requisition number, interview names, anything else", "Your memory"],
          ],
        },
        {
          type: "p",
          text: `The two columns most templates skip are the useful ones. **Resume version** matters once you tailor your resume for different jobs: when a recruiter calls, you want the version they saw in front of you. **Hiring system** tells you how to read the portal's status (see [Workday application status meanings](${blogPath("workday-application-status")})) and which login to use.`,
        },
      ],
    },
    {
      id: "statuses",
      title: "One status list, used the same way every time",
      blocks: [
        {
          type: "table",
          caption: "The seven statuses",
          head: ["Status", "Use it when"],
          rows: [
            ["Saved", "You plan to apply but haven't yet"],
            ["Applied", "You sent the application"],
            ["Screen", "A recruiter call or first-round screen is booked or done"],
            ["Interview", "You're in interviews with the team"],
            ["Offer", "You have an offer"],
            ["Rejected", "They said no"],
            ["No reply", "You followed up and still heard nothing; you've moved on"],
          ],
        },
        {
          type: "p",
          text: "Keep it to these seven. A list of twenty statuses is hard to keep up, and the counts below stop making sense.",
        },
      ],
    },
    {
      id: "follow-up-formula",
      title: "How the follow-up date and colors work",
      blocks: [
        {
          type: "p",
          text: "The formula in column I adds seven days to the date in column E, and stays blank until you enter a date. Want two weeks instead? Change the 7 to 14.",
        },
        {
          type: "p",
          text: 'The color rule highlights a row when its status is still Applied and its follow-up date is today or earlier. Once you follow up, change the date in I by hand to the next check-in, or move the status on. Add a second rule with the formula =OR($G2="Rejected",$G2="No reply") and a gray fill to fade out closed rows.',
        },
      ],
    },
    {
      id: "weekly-review",
      title: "A 15-minute weekly review",
      blocks: [
        {
          type: "ol",
          items: [
            "Sort by Follow-up date and send the follow-ups that are due.",
            "Update every status that changed this week. Check each hiring system's portal for the ones that went quiet.",
            "Move anything 30 days old with no reply to No reply.",
            "Look at the Saved rows and pick the ones worth applying to this week.",
            "Glance at the counts (next section) and decide one thing to change.",
          ],
        },
      ],
    },
    {
      id: "numbers-to-watch",
      title: "The numbers to watch",
      blocks: [
        {
          type: "p",
          text: "Put these in a spare column or a second tab to count each status:",
        },
        {
          type: "ul",
          items: [
            '=COUNTIF(G:G,"Applied") for open applications.',
            '=COUNTIF(G:G,"Screen") for screens.',
            '=COUNTIF(G:G,"Interview") for interviews.',
          ],
        },
        {
          type: "p",
          text: `Where the numbers stall tells you what to fix. Lots of applications and no screens usually points to the resume or the fit: check that each one shows the post's must-haves with the free [job match check](${SEO_PATHS.jobMatch}). Screens that don't become interviews point to the first call, and interviews that don't become offers point to the interviews.`,
        },
      ],
    },
    {
      id: "job-search-log",
      title: "Using it as a job search log for benefits",
      blocks: [
        {
          type: "p",
          text: `If you claim unemployment benefits, you may have to record where you applied. Washington State, for example, says you must keep a log of all your job search activities and may contact the employers you list ([Washington ESD](${WASHINGTON_LOG})). In the UK, a Universal Credit claimant commitment can include regular work search activity ([GOV.UK](${UK_CLAIMANT_COMMITMENT})).`,
        },
        {
          type: "p",
          text: "This sheet already holds most of what those logs ask for: the employer, the job, the date and the contact. Rules differ by state and country, so check what your own program wants and add any column it asks for, such as how you applied.",
        },
      ],
    },
    {
      id: "when-a-sheet-stops-working",
      title: "When a sheet stops keeping up",
      blocks: [
        {
          type: "p",
          text: "A sheet works well until you're applying to many jobs a week and the updates arrive by email faster than you can copy them in. That's the point where people stop updating it.",
        },
        {
          type: "p",
          text: `Otto's [job application tracker](${SEO_PATHS.applicationTracker}) keeps the same information on a board, with the resume you sent and a follow-up reminder. A free account tracks up to ${TRACKER_LIMITS.free.toLocaleString("en-US")} applications ([see plans](/pricing)).`,
        },
        {
          type: "tool",
          tool: "resumeChecker",
          text: "Before your next application goes in the sheet, check the resume version you're sending with the free resume checker. It shows the text hiring software pulls from your file.",
        },
      ],
    },
  ],
  faq: [
    {
      question: "Is there an Excel version of this tracker?",
      answer:
        "The same pieces work in Excel. Paste the columns into A1 and use Text to Columns, make the dropdown with Data Validation, and add the color rule with Conditional Formatting and “Use a formula”.",
    },
    {
      question: "What columns should a job application tracker have?",
      answer:
        "At least company, role, link, date applied, status and follow-up date. Resume version and hiring system are worth adding: they tell you which file the recruiter saw and how to read the portal's status.",
    },
    {
      question: "When should I follow up on a job application?",
      answer:
        "About a week after applying is a common point to check in, which is why the formula adds seven days. Change it to suit you, and follow up once or twice, not more.",
    },
    {
      question: "Should I track jobs I haven't applied to yet?",
      answer:
        "Yes, with the Saved status. It keeps the job post's link and lets you plan the week. Clear out Saved rows you've decided against during your weekly review.",
    },
    {
      question: "Can I use this as a work search log for unemployment?",
      answer:
        "It covers most of what those logs ask for, but each state or country sets its own rules. Check what your program requires and add any missing column, such as how you applied.",
    },
  ],
  tools: ["resumeChecker", "jobMatch"],
  related: [
    "workday-application-status",
    "tailor-resume-with-chatgpt",
    "instant-rejection-knockout-questions",
  ],
};
