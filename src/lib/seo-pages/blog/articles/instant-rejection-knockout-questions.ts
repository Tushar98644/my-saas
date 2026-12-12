import { PLANS } from "@/config/plans";
import { atsPath, blogPath } from "../../paths";
import { BLOG_AUTHOR } from "../author";
import type { BlogArticle } from "../types";

const HR_DIVE =
  "https://www.hrdive.com/news/near-instant-rejections-may-have-changed-job-search-behavior/875085/";
const GREENHOUSE_AUTO_REJECT =
  "https://support.greenhouse.io/hc/en-us/articles/360000653472-Auto-reject";
const GREENHOUSE_MATCHING =
  "https://support.greenhouse.io/hc/en-us/articles/41396009937307-Talent-Matching";
const WORKDAY_RULES =
  "https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/prospect-and-candidate-management/uwd1485375819245.html?toc=3.3.1.7";
const ASHBY_AUTO_REJECT = "https://docs.ashbyhq.com/auto-reject-applications";
const ICIMS_KNOCKOUT = "https://www.icims.com/blog/recruiting-process-automation/";
const TALEO_DISQUALIFY =
  "https://docs.oracle.com/en/cloud/saas/taleo-enterprise/otfru/c-prescreeningsectioninrequisition.html";
const SAP_DISQUALIFY = "https://userapps.support.sap.com/sap/support/knowledge/en/2204476";
const SMARTRECRUITERS_KNOCKOUT =
  "https://learning.sap.com/courses/smartrecruiters-for-sap-successfactors-academy/creating-rejection-screening-questions_ed2425b9-fd44-4e3d-ab8b-e96adca1c225";
const WORKABLE_KNOCKOUT = "https://help.workable.com/hc/en-us/articles/115012238688";
const BAMBOOHR_DISQUALIFY = "https://help.bamboohr.com/s/article/587638";
const RECRUITEE_KNOCKOUT = "https://support.recruitee.com/articles/6108676";

export const instantRejectionKnockoutQuestions: BlogArticle = {
  slug: "instant-rejection-knockout-questions",
  title: "Rejected Minutes After Applying? Blame Knockout Questions",
  crumb: "Instant rejections",
  description:
    "Rejected minutes after you applied? It's usually a knockout question on the form. See how each hiring system handles them and what to check first.",
  topic: "Applications",
  published: "2026-12-09",
  updated: "2026-12-09",
  author: BLOG_AUTHOR,
  lead: "A rejection email that lands ten minutes after you apply feels like a robot read your resume and binned it. Usually it's simpler than that: one of your answers on the application form matched a rule the employer set up in advance.",
  top: {
    kind: "checklist",
    title: "Before you press Apply",
    intro:
      "These are the questions most often set up to reject automatically. Check each one against the job post before you start the form.",
    items: [
      "Work permit: are you allowed to work in the job's country, and will you need sponsorship now or later?",
      "Location: can you work from where the job is, or relocate, or come in on the days it asks?",
      "Years: do you have the years of experience the post lists as required, in the skill it names?",
      "License or certificate: does the job need one you hold right now, in that state or country?",
      "Degree: is a degree required, or does the post say “or equivalent experience”?",
      "Schedule: can you work the shifts, weekends, on-call or travel it describes?",
      "Start date: can you start when they need you?",
      "Pay: if the form asks your expected pay, does the posted range work for you?",
    ],
  },
  sections: [
    {
      id: "short-answer",
      title: "The short answer: it's usually your form answers",
      blocks: [
        {
          type: "p",
          text: "Most hiring systems let an employer mark some form questions as **knockout questions** (also called disqualifying or screening questions). Pick the answer they marked, and the system turns you down the moment you submit. No one reads your resume first.",
        },
        {
          type: "p",
          text: `It happens a lot. In a JobAssist survey of nearly 7,000 adults in the US, UK, Canada and Australia, [reported by HR Dive](${HR_DIVE}) in November 2026, nearly half of people who had applied for a job in the past year said they'd been rejected within ten minutes of applying.`,
        },
      ],
    },
    {
      id: "what-they-look-like",
      title: "What knockout questions look like",
      blocks: [
        {
          type: "p",
          text: "They're almost always yes/no or pick-from-a-list questions, because those are easy for software to check. Here are typical ones (made-up examples, written the way real forms ask them):",
        },
        {
          type: "ul",
          items: [
            "“Are you legally authorized to work in the United States?”",
            "“Will you now or in the future require sponsorship for employment visa status?”",
            "“Do you have at least 3 years of experience with Salesforce administration?”",
            "“Are you able to work on-site in our Denver office three days a week?”",
            "“Do you hold an active RN license in Texas or a multistate license?”",
            "“Are you available to work weekends?”",
            "“What is your highest level of education completed?”",
          ],
        },
        {
          type: "p",
          text: "A free-text box (“Tell us why you're interested”) is rarely a knockout, because there's no single answer to match. A person reads those, if anyone does.",
        },
      ],
    },
    {
      id: "by-system",
      title: "Knockout rules in each hiring system",
      blocks: [
        {
          type: "p",
          text: "Here's what the makers of the common systems say in their own help pages. Every employer decides whether to turn these rules on, so treat this as what's possible, not what every company does.",
        },
        {
          type: "table",
          caption: "Automatic rejection on form answers, from each maker's docs",
          head: ["System", "What its docs say", "Source"],
          rows: [
            [
              `[Greenhouse](${atsPath("greenhouse")})`,
              "Employers can reject automatically on some answers to yes/no and pick-from-a-list questions.",
              `[Greenhouse help](${GREENHOUSE_AUTO_REJECT})`,
            ],
            [
              `[Workday](${atsPath("workday")})`,
              "Employers can set rules that turn applicants down automatically, such as anyone not allowed to work in the job's country.",
              `[Workday docs](${WORKDAY_RULES})`,
            ],
            [
              `[Ashby](${atsPath("ashby")})`,
              "Rules can reject an application when it's sent, based on its form answers, and the email can be held back for days.",
              `[Ashby docs](${ASHBY_AUTO_REJECT})`,
            ],
            [
              `[iCIMS](${atsPath("icims")})`,
              "Employers can add knock-out questions that screen applicants out when they apply.",
              `[iCIMS](${ICIMS_KNOCKOUT})`,
            ],
            [
              `[Taleo](${atsPath("taleo")})`,
              "Disqualification questions must be answered, and the answers can disqualify you automatically.",
              `[Oracle docs](${TALEO_DISQUALIFY})`,
            ],
            [
              `[SAP SuccessFactors](${atsPath("successfactors")})`,
              "A wrong answer to a disqualifier question rejects you automatically, and rated questions can have a minimum score.",
              `[SAP note](${SAP_DISQUALIFY})`,
            ],
            [
              `[SmartRecruiters](${atsPath("smartrecruiters")})`,
              "Any yes/no or dropdown question can be a knock-out. By default the rejection email goes out an hour later.",
              `[SAP Learning](${SMARTRECRUITERS_KNOCKOUT})`,
            ],
            [
              `[Workable](${atsPath("workable")})`,
              "Knock-out questions are yes/no only. The knock-out answer disqualifies you, and you aren't told.",
              `[Workable help](${WORKABLE_KNOCKOUT})`,
            ],
            [
              `[BambooHR](${atsPath("bamboohr")})`,
              "A yes/no question can be set to disqualify you automatically.",
              `[BambooHR help](${BAMBOOHR_DISQUALIFY})`,
            ],
            [
              `[Recruitee](${atsPath("recruitee")})`,
              "Knockout questions disqualify the wrong answer automatically and can send the rejection email too.",
              `[Recruitee help](${RECRUITEE_KNOCKOUT})`,
            ],
          ],
        },
        {
          type: "note",
          text: "Notice the timing. Some systems send the no within minutes, some wait an hour, Ashby can hold it for days, and Workable may not tell you at all. A slow rejection can still be an automatic one.",
        },
      ],
    },
    {
      id: "other-reasons",
      title: "Other reasons for a fast no",
      blocks: [
        {
          type: "ul",
          items: [
            "**The job was already filled** or paused, and the posting stayed up. Some teams close every remaining application at once.",
            "**You applied to the same job before.** Some systems flag a repeat application, and the recruiter may close the new one.",
            "**Your location didn't fit.** A home address outside the hiring area can be screened out by a recruiter in seconds, even without a rule.",
            "**A recruiter was fast.** Recruiters working through a pile can spot a clear mismatch in seconds.",
          ],
        },
      ],
    },
    {
      id: "not-a-robot",
      title: "What's probably not happening",
      blocks: [
        {
          type: "p",
          text: "The popular story is that software scores every resume and throws most of them away before a person sees them. That's not what the makers' docs describe. The AI features they document rank, label or sort applicants for a recruiter to read; the automatic rejections they document come from rules on form answers.",
        },
        {
          type: "p",
          text: `Greenhouse, for example, says its Talent Matching labels each applicant from Strong match to Limited match and never advances or rejects anyone by itself ([Greenhouse help](${GREENHOUSE_MATCHING})). Your resume still matters a great deal, because it decides who gets read first. It's just rarely the reason for a rejection that arrives in minutes.`,
        },
      ],
    },
    {
      id: "answer-truthfully",
      title: "Answer truthfully, and the same way every time",
      blocks: [
        {
          type: "p",
          text: "It's tempting to click “yes” to get past the gate. Don't. Your answers stay on your record at that employer, recruiters read them when they open your application, and they're checked again at the offer stage. A false answer about work authorization or a license can get an offer pulled after you've resigned from your current job.",
        },
        {
          type: "p",
          text: "Being consistent matters too. If you apply to several jobs at one company, the recruiter may see all of them side by side. Write your standard answers down once (work rights, notice period, pay range, willingness to relocate) and reuse them.",
        },
        {
          type: "p",
          text: `Otto for Chrome can do that part for you. On ${PLANS.pro.name}, Fill with Otto fills Greenhouse, Lever, Ashby and Workday forms from your resume and saved answers, leaves self-identification and consent questions to you, and never presses Submit ([see plans](/pricing)).`,
        },
      ],
    },
    {
      id: "check-the-must-haves",
      title: "Check the must-haves before you fill in the form",
      blocks: [
        {
          type: "p",
          text: "Read the job post like a recruiter: find the lines that say required, must, minimum or essential, and check each one against your real situation. If one of them is a firm no (a license you don't hold, a country you can't work in), the form will likely turn you down, and your time is better spent on the next job.",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Paste the post and your resume into the free job match check. It lists the skills the post names and which ones your resume shows, so you can spot a missing must-have before you start the form.",
        },
        {
          type: "p",
          text: `If the missing piece is years of experience, read [entry-level jobs that want experience](${blogPath("entry-level-jobs-requiring-experience")}) for how firm that number usually is.`,
        },
      ],
    },
    {
      id: "rejected-anyway",
      title: "Rejected anyway? What to do next",
      blocks: [
        {
          type: "ol",
          items: [
            "**Check your answers.** Most systems show a copy of your application. If you picked the wrong answer by mistake (a “No” to work authorization when you meant “Yes”), contact the recruiter once, explain, and ask if you can be reconsidered.",
            "**Don't reapply with different answers.** The recruiter can often see both applications, and a changed answer looks worse than the original no.",
            "**Look for other jobs at the same company.** A knockout on one job doesn't block the rest, unless the reason (like work rights) applies to all of them.",
            "**Note the reason.** If the same question keeps knocking you out, adjust your search: other locations, remote roles, or jobs that don't need the license.",
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: "Why was I rejected minutes after applying?",
      answer:
        "Most often, one of your form answers matched a knockout rule the employer set up, such as work authorization, location or years of experience. Less often, the job was already filled or a recruiter screened you out quickly.",
    },
    {
      question: "Is an instant rejection email automated?",
      answer:
        "Usually, yes. Systems like Greenhouse, SmartRecruiters and Recruitee can send the rejection automatically when an answer matches a knockout rule. Some send it at once, some wait an hour, and some hold it for days.",
    },
    {
      question: "Can I reapply after a knockout rejection?",
      answer:
        "You can apply to other jobs at the same company. Reapplying to the same job with different answers is a bad idea: the recruiter may see both, and the answers stay on your record.",
    },
    {
      question: "Does AI reject resumes automatically?",
      answer:
        "Not in the way people fear. The AI features the big systems document rank or label applicants for a recruiter. The automatic rejections they document come from rules on form answers.",
    },
    {
      question: "Should I answer “yes” to get past a knockout question?",
      answer:
        "No. Answers are checked again later, and a false answer about work authorization, a license or a degree can cost you the offer after you've accepted it.",
    },
  ],
  tools: ["jobMatch", "resumeChecker"],
  related: [
    "workday-application-status",
    "entry-level-jobs-requiring-experience",
    "tailor-resume-with-chatgpt",
  ],
};
