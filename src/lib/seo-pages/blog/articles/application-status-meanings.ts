import { TRACKER_LIMITS } from "@/config/plans";
import { SEO_PATHS, atsPath, blogPath } from "../../paths";
import { BLOG_AUTHOR } from "../author";
import type { BlogArticle } from "../types";

export const applicationStatusMeanings: BlogArticle = {
  slug: "greenhouse-icims-taleo-application-status",
  title: "Greenhouse, iCIMS and Taleo Status Meanings, Decoded",
  crumb: "Application status meanings",
  description:
    "What Greenhouse, iCIMS, Taleo, SuccessFactors, Lever and Ashby application statuses mean, from each maker's own docs, and what to do at each one.",
  topic: "Applications",
  published: "2026-12-09",
  updated: "2026-12-09",
  author: BLOG_AUTHOR,
  lead: "Most application statuses tell you where your application sits, not what anyone decided. Each employer names its own steps, so the same label can mean different things at two companies. Here's what each system's own documentation says, and what to do next.",
  top: {
    kind: "checklist",
    title: "Which hiring system is this job on?",
    intro:
      "Look at the address of the application page itself, not the company's careers home page. The first match tells you the system.",
    items: [
      "boards.greenhouse.io or job-boards.greenhouse.io: Greenhouse",
      "jobs.lever.co: Lever",
      "jobs.ashbyhq.com: Ashby",
      "myworkdayjobs.com: Workday",
      "icims.com anywhere in the address: iCIMS",
      "taleo.net: Oracle Taleo",
      "successfactors.com or successfactors.eu: SAP SuccessFactors",
      "Still not sure? The footer of the form or the privacy notice often names the software.",
    ],
  },
  sections: [
    {
      id: "short-answer",
      title: "The short answer: a status is the employer's label",
      blocks: [
        {
          type: "p",
          text: "Hiring software lets each employer choose the words you see. Oracle's Taleo docs say administrators can customize the job submission statuses shown to candidates ([Oracle docs](https://docs.oracle.com/en/cloud/saas/taleo-enterprise/otcug/c-jobsubmissionstatus.html)). SAP SuccessFactors keeps an internal label and a separate candidate label for each status ([SAP note](https://userapps.support.sap.com/sap/support/knowledge/en/2536174)). And the software makers themselves won't tell you more:",
        },
        {
          type: "ul",
          items: [
            "Greenhouse says it is “solely a processor of candidate applications” and won't share the status of any application; it sends you to the company ([Greenhouse help center](https://support.greenhouse.io/hc/en-us/articles/360037854231-Candidate-inquiries-about-application-status)).",
            "iCIMS says you can check your status in your job seeker dashboard, and that questions about it go to the company you applied to ([iCIMS job seeker help](https://team.icims.com/jobseekerhelp)).",
          ],
        },
        {
          type: "p",
          text: "So read a status as “where my file is,” and read an email from a person as the real news.",
        },
      ],
    },
    {
      id: "status-table",
      title: "Status meanings by system",
      blocks: [
        {
          type: "table",
          caption: "What each status means, from the maker's docs where they say",
          head: ["System", "Status you see", "What it means", "What to do"],
          rows: [
            [
              "Greenhouse",
              "Active (in MyGreenhouse)",
              "Your application is open. Every application starts as active.",
              "Wait about two weeks, then follow up",
            ],
            [
              "Greenhouse",
              "Inactive (in MyGreenhouse)",
              "With statuses on, it turns inactive after a rejection email is sent, or four days after the rejection date if none was sent.",
              "Move on; ask for feedback only if you interviewed",
            ],
            [
              "iCIMS",
              "Under Review, Under Consideration, In Progress",
              "Labels the employer set for its own steps. They don't confirm that a person has read your file.",
              "Follow up after about two weeks",
            ],
            [
              "Taleo",
              "Draft",
              "You started the application but didn't submit it.",
              "Finish and submit it, or it doesn't count",
            ],
            [
              "Taleo",
              "Complete or Completed",
              "You finished the application and clicked Submit. It says nothing about a review or a decision.",
              "Note the date and wait",
            ],
            [
              "Taleo",
              "Withdrawn",
              "You withdrew the application.",
              "Reapply only if the job is still open",
            ],
            [
              "SuccessFactors",
              "The employer's own label",
              "Each status has a candidate label the employer writes, separate from the one recruiters see.",
              "Treat it like iCIMS: a step, not a decision",
            ],
            [
              "Lever, Ashby",
              "Usually none",
              "We found no candidate status page in their public docs, so email is your status.",
              "Watch your inbox and spam folder",
            ],
          ],
        },
        {
          type: "p",
          text: "Sources: [MyGreenhouse application tracking](https://support.greenhouse.io/hc/en-us/articles/35745912017435-MyGreenhouse-Application-Tracking), [Oracle Taleo job submission statuses](https://docs.oracle.com/en/cloud/saas/taleo-enterprise/otcug/c-jobsubmissionstatus.html), [Oracle: what's a completed submission](https://docs.oracle.com/en/cloud/saas/taleo-enterprise/otfru/c-completedcandidatesubmission.html).",
        },
      ],
    },
    {
      id: "greenhouse",
      title: "Greenhouse: Application Review and MyGreenhouse",
      blocks: [
        {
          type: "p",
          text: "Every Greenhouse job starts with an Application Review stage and ends with an Offer stage; the steps between are up to the employer ([Greenhouse help center](https://support.greenhouse.io/hc/en-us/articles/115002194903-Interview-plan-overview)). Recruiters screen applicants in Application Review, and that's also where automatic rules can advance or reject people.",
        },
        {
          type: "p",
          text: "If you applied on a Greenhouse job board, a free MyGreenhouse account shows your applications in one place. According to Greenhouse, an application shows as active by default and turns inactive after a rejection, and candidates aren't notified when it changes. So an inactive application with no email usually means the employer has closed it for you.",
        },
        {
          type: "p",
          text: `More about how Greenhouse reads and searches resumes is in our [Greenhouse guide](${atsPath("greenhouse")}).`,
        },
      ],
    },
    {
      id: "icims",
      title: "iCIMS: Under Review, Under Consideration and the rest",
      blocks: [
        {
          type: "p",
          text: "iCIMS doesn't publish one list of candidate statuses, because each employer sets its own. Pages that claim “Under Consideration” always comes before or after “Under Review” are guessing; the order depends on how that company built its steps.",
        },
        {
          type: "ul",
          items: [
            "**What you can rely on:** the status changed, so someone or something moved your application.",
            "**What you can't:** that a recruiter read it, or that a decision is near.",
            "**What helps:** iCIMS employers can add knock-out questions that screen applicants out when they apply ([iCIMS blog](https://www.icims.com/blog/recruiting-process-automation/)). If a rejection arrives fast, look at your form answers first.",
          ],
        },
        {
          type: "p",
          text: `See the [iCIMS guide](${atsPath("icims")}) for what else iCIMS documents.`,
        },
      ],
    },
    {
      id: "taleo",
      title: "Taleo: what “Completed” does and doesn't mean",
      blocks: [
        {
          type: "p",
          text: "Oracle defines a completed submission as one where the candidate finished the application and clicked Submit ([Oracle docs](https://docs.oracle.com/en/cloud/saas/taleo-enterprise/otfru/c-completedcandidatesubmission.html)). That's all it means. It isn't a sign that the job is filled or that you were turned down.",
        },
        {
          type: "p",
          text: "Two Taleo facts matter more than the status. Disqualification questions must be answered, and your answers can disqualify you automatically. Employers can also mark skills and questions as Required, and recruiters can list only the people who meet every Required one ([Oracle docs](https://docs.oracle.com/en/cloud/saas/taleo-enterprise/21b/otfru/prescreening-candidates.html)).",
        },
        {
          type: "p",
          text: `More in our [Taleo guide](${atsPath("taleo")}).`,
        },
      ],
    },
    {
      id: "successfactors-lever-ashby",
      title: "SuccessFactors, Lever and Ashby",
      blocks: [
        {
          type: "ul",
          items: [
            `**SAP SuccessFactors:** the status you see is the candidate label the employer wrote. A wrong answer to a disqualifier question rejects you automatically, and employers can set a minimum score on rated questions ([SAP note](https://userapps.support.sap.com/sap/support/knowledge/en/2204476)). See the [SuccessFactors guide](${atsPath("successfactors")}).`,
            `**Lever:** recruiters may see a Talent Fit percentage for how closely your skills match, and Lever says recruiters make the final call ([Lever](https://www.lever.co/ai-features)). See the [Lever guide](${atsPath("lever")}).`,
            `**Ashby:** employers can set rules that reject an application automatically when it's sent, based on its form answers, and the email can be held back for days ([Ashby docs](https://docs.ashbyhq.com/auto-reject-applications)). See the [Ashby guide](${atsPath("ashby")}).`,
          ],
        },
        {
          type: "note",
          text: "**“Flagged as spam” on Ashby.** Ashby can check whether a person or a bot sent an application form, and its docs warn that a strict setting “might cause Ashby to reject applications from actual candidates” ([Ashby docs](https://docs.ashbyhq.com/job-board-application-spam-protection)). If a form won't go through, try again later, and if it still fails, email the company's recruiter with the job link.",
        },
      ],
    },
    {
      id: "silent-rejections",
      title: "Why the rejection email may be late, or never come",
      blocks: [
        {
          type: "p",
          text: "Silence doesn't always mean you're still in the running. Ashby lets employers hold rejection emails back for days, Workable's knock-out answers disqualify you without telling you ([Workable help center](https://help.workable.com/hc/en-us/articles/115012238688)), and where an employer turns on MyGreenhouse statuses, Greenhouse marks an application inactive four days after a rejection even when no email went out. Many employers never send one at all.",
        },
        {
          type: "p",
          text: `Workday has its own set of statuses; see [Workday application status meanings](${blogPath("workday-application-status")}). For every system, the [hiring systems hub](${SEO_PATHS.ats}) lists what each maker documents.`,
        },
      ],
    },
    {
      id: "what-to-do",
      title: "What to do at each status",
      blocks: [
        {
          type: "ol",
          items: [
            "**Submitted, Complete or Active:** note the date. Don't follow up yet.",
            `**Still the same after about two weeks:** send a short follow-up to the recruiter. Use one of these [follow-up email templates](${blogPath("follow-up-email-after-applying")}).`,
            "**A status change after an interview:** if nobody has emailed, ask the person who scheduled your interview where things stand.",
            "**Inactive, Not selected or Rejected:** move on. If you interviewed, a polite one-line request for feedback is fine.",
            "**No change after a month and no reply to your follow-up:** treat it as closed and spend your time on newer posts.",
          ],
        },
      ],
    },
    {
      id: "keep-one-list",
      title: "Keep every status in one place",
      blocks: [
        {
          type: "p",
          text:
            "Each employer is a separate account, even on the same system, so statuses end up scattered across a dozen logins. Keep one list with the company, the job link, the system, the date you applied and the latest status. A [Google Sheets tracker template](" +
            blogPath("job-application-tracker-google-sheets") +
            ") works fine.",
        },
        {
          type: "p",
          text: `Otto's [job application tracker](${SEO_PATHS.applicationTracker}) holds up to ${TRACKER_LIMITS.free.toLocaleString("en-US")} applications with a follow-up reminder for each, on a free account. Move a card when its status changes.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "What does “Under Consideration” mean on iCIMS?",
      answer:
        "It's a label the employer chose for one of its steps. It means your application is still open, but it doesn't confirm that a person has read it. If it hasn't changed in about two weeks, follow up with the recruiter.",
    },
    {
      question: "Does Taleo “Submission status: Completed” mean I was rejected?",
      answer:
        "No. Oracle's docs define a completed submission as one where you finished the application and clicked Submit. It says nothing about a review or a decision.",
    },
    {
      question: "Can Greenhouse tell me my application status?",
      answer:
        "No. Greenhouse says it processes applications for employers and won't share the status of any application, so contact the company. If you applied on a Greenhouse job board, MyGreenhouse shows whether each application is active or inactive.",
    },
    {
      question: "Why did my status change with no email?",
      answer:
        "Many systems change the status before, or instead of, sending an email. Greenhouse, for example, doesn't notify candidates when an application turns inactive. Read the change as a hint and wait for a person to confirm it.",
    },
    {
      question: "Can I see if a recruiter opened my application?",
      answer:
        "Not in the systems covered here. None of their public docs describe showing candidates when a recruiter views an application.",
    },
  ],
  tools: ["resumeChecker", "jobMatch"],
  related: ["workday-application-status", "follow-up-email-after-applying", "how-to-get-past-ats"],
};
