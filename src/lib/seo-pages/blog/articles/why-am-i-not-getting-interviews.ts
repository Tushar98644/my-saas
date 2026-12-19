import { FREE_JOB_MATCHES, PLANS, TRACKER_LIMITS } from "@/config/plans";
import { SEO_PATHS, atsPath, blogPath } from "../../paths";
import { BLOG_AUTHOR } from "../author";
import type { BlogArticle } from "../types";

export const whyAmINotGettingInterviews: BlogArticle = {
  slug: "why-am-i-not-getting-interviews",
  title: "Not Getting Interviews? A 10-Minute Resume Diagnosis",
  crumb: "Not getting interviews",
  description:
    "Not getting interviews? Run four free checks in 10 minutes: can software read your resume, do your lines show results, do you match the post, right level?",
  topic: "Job search",
  published: "2026-12-09",
  updated: "2026-12-09",
  author: BLOG_AUTHOR,
  lead: "When applications go out and nothing comes back, the cause is usually one of four things: software can't read your file, your lines don't show results, your resume doesn't show the job's must-haves, or you're aiming at the wrong level. You can test all four in about ten minutes, for free.",
  top: {
    kind: "checklist",
    title: "The 10-minute diagnosis",
    intro:
      "Pick one job you really want and run these four checks in order. Stop at the first one that fails, fix it, then move on to the next.",
    items: [
      "Can software read your file? Upload it to the free resume checker and compare the text it pulls with what you wrote. (2 minutes)",
      "Do your lines show results? Paste your bullets into the free resume bullet checker and rewrite the ones it flags. (3 minutes)",
      "Does your resume show this job's must-haves? Paste the post and your resume into the free job match check and read the missing skills. (3 minutes)",
      "Are you aiming at the right level? Paste the post into the free job post checker to see what similar open jobs ask for. (2 minutes)",
    ],
  },
  sections: [
    {
      id: "start-with-your-numbers",
      title: "Start with your numbers",
      blocks: [
        {
          type: "p",
          text: "Before you change anything, count two things for the last month: how many applications you sent, and how many got a reply from a person (a recruiter email, a screening call, an interview invite). Automatic “we received your application” emails don't count. The pattern tells you where to look first.",
        },
        {
          type: "table",
          caption: "What your pattern usually points to",
          head: ["What you see", "Likely cause", "Start with"],
          rows: [
            [
              "No replies at all, from any kind of job",
              "The file, the lines, or the match",
              "Checks 1, 2 and 3",
            ],
            [
              "Rejections within minutes or hours",
              "An answer on the application form, not your resume",
              "The form answers in check 3",
            ],
            [
              "Recruiter calls, but no interviews after them",
              "Level, pay or how you tell your story",
              "Check 4, then your pitch",
            ],
            [
              "Replies only from one kind of job",
              "You're a stronger fit there",
              "Apply to more jobs like those",
            ],
          ],
        },
        {
          type: "p",
          text:
            "One more thing to rule out: some posts aren't real openings. If most of your silence comes from a few companies that seem to post the same job again and again, read [how to tell if it's a ghost job](" +
            blogPath("is-it-a-ghost-job") +
            ").",
        },
      ],
    },
    {
      id: "check-1-reading",
      title: "Check 1: can software read your file?",
      blocks: [
        {
          type: "p",
          text: "Hiring systems copy the text out of your file into their own fields, and recruiters then search that text. If the copy comes out jumbled, a recruiter searching for your skills may never see you. The makers say this openly:",
        },
        {
          type: "ul",
          items: [
            "**Greenhouse** can't read resumes over 2.5 MB, and columns, tables and contact details in a header, footer or text box trip it up ([Greenhouse help center](https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse)).",
            "**Lever** can't read images, or likely any file whose text you can't highlight ([Lever help center](https://help.lever.co/s/article/Understanding-Resume-Parsing)).",
            "**Workday** says what it reads varies with the file's layout and word order, and files without images work best ([Workday docs](https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/set-up-prospects-and-candidates/hdc1552497830785.html)).",
          ],
        },
        {
          type: "tool",
          tool: "resumeChecker",
          text: "Upload your resume to the free resume checker. Check that your name, email and phone come out at the top, and that each job title sits next to its company and dates. If two columns come out mixed together, that's your first fix.",
        },
        {
          type: "p",
          text: "The usual fixes: one column, contact details in the main body instead of the header, no text inside images, and a PDF exported from a word processor rather than a scan.",
        },
      ],
    },
    {
      id: "check-2-lines",
      title: "Check 2: do your lines show results?",
      blocks: [
        {
          type: "p",
          text: "Once a person opens your resume, each line has a few seconds to say what you did and what came of it. Lines that only list duties (“Responsible for customer emails”) read the same as everyone else's.",
        },
        {
          type: "example",
          title: "Before and after",
          context: "A made-up customer support line",
          text: "Before: Responsible for answering customer tickets. After: Answered about 60 tickets a day across email and chat, and wrote 12 help articles that cut repeat questions about billing.",
          why: "The second version starts with a verb, gives the scale, and ends on a result a manager cares about.",
        },
        {
          type: "p",
          text: `The free [resume bullet checker](${SEO_PATHS.bulletChecker}) flags lines that start weak, miss a result or lean on stock phrases. For a simple pattern to rewrite them, see the [XYZ resume formula with 30 examples](${blogPath("xyz-resume-formula")}).`,
        },
      ],
    },
    {
      id: "check-3-must-haves",
      title: "Check 3: does your resume show this job's must-haves?",
      blocks: [
        {
          type: "p",
          text: "Most job posts have three to six real requirements hidden among the nice-to-haves. Hiring software tends to check them one at a time:",
        },
        {
          type: "ul",
          items: [
            "In Greenhouse's keyword filter, a word in your application counts only if it matches the recruiter's search word exactly ([Greenhouse help center](https://support.greenhouse.io/hc/en-us/articles/27104809835291-Talent-Filtering)).",
            "Where an employer turns on Workday HiredScore's newer grading, it checks each listed qualification against your resume one by one ([Workday release notes](https://doc.workday.com/hiredscore/en-us/workday-hiredscore/hiredscore-release-notes/2026/august/wednesday--5th-august.html)).",
            "With AI review on, Ashby marks each of the team's criteria as met, not met or undecided ([Ashby docs](https://docs.ashbyhq.com/ai-assisted-application-review)).",
          ],
        },
        {
          type: "p",
          text: "So every must-have you really meet needs a line that proves it, in the post's own words. If the post says “stakeholder management” and your resume says “worked with other teams,” a search for the post's phrase won't find you.",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Paste the job post and your resume into the free job match check. It lists the skills the post names and which ones your resume shows, so you can see the gaps in one screen.",
        },
        {
          type: "note",
          text:
            "**Check your form answers too.** Many systems let employers reject applications automatically based on answers to yes/no questions, such as work authorization or a required license ([Greenhouse](https://support.greenhouse.io/hc/en-us/articles/360000653472-Auto-reject), [Workday](https://doc.workday.com/admin-guide/en-us/human-capital-management/recruiting/candidates/prospect-and-candidate-management/uwd1485375819245.html?toc=3.3.1.7)). If you're rejected within hours, it's often a form answer, not your resume. Answer truthfully, and the same way every time. More in [rejected minutes after applying](" +
            blogPath("instant-rejection-knockout-questions") +
            ").",
        },
        {
          type: "p",
          text: `For how AI screening reads requirements, see [how to write a resume for AI screening](${blogPath("resume-for-ai-screening")}).`,
        },
      ],
    },
    {
      id: "check-4-level",
      title: "Check 4: are you aiming at the right level?",
      blocks: [
        {
          type: "p",
          text: "A strong resume still gets no replies if it's aimed at the wrong level: senior roles with two years of experience, or entry-level roles that quietly expect five. Read the post for the minimum years and the tools it names, then compare it with similar jobs.",
        },
        {
          type: "p",
          text: `The free [job post checker](${SEO_PATHS.jobPostChecker}) shows how many years similar open posts at the same level ask for, and which skills they name. If this post asks for far more than its peers, it may be a stretch. If you sit right in the middle, the problem is more likely one of the first three checks. Entry-level posts are a special case; see [entry-level jobs that want experience](${blogPath("entry-level-jobs-requiring-experience")}).`,
        },
      ],
    },
    {
      id: "fewer-better-matched-jobs",
      title: "Apply to fewer, better-matched jobs",
      blocks: [
        {
          type: "p",
          text: "Sending more applications rarely fixes a matching problem; it repeats it. Indeed's own advice on silence after applying is to focus on fewer, better-matched roles where you meet most of the qualifications ([Indeed](https://www.indeed.com/news/releases/ghost-jobs-explained)).",
        },
        {
          type: "p",
          text: `Otto reads open jobs from employers' own career sites and ranks them against your resume. A free account shows your ${FREE_JOB_MATCHES} closest matches; ${PLANS.pro.name} shows every match. On ${PLANS.pro.name}, Otto's Chrome extension also fills Greenhouse, Lever, Ashby and Workday application forms from your resume and saved answers, and you check each answer and press Submit yourself. See [pricing](/pricing) for what each plan includes.`,
        },
      ],
    },
    {
      id: "apply-early",
      title: "Apply while the post is new",
      blocks: [
        {
          type: "p",
          text: `Greenhouse says most recruiters review applications in the order they arrive ([Greenhouse blog](https://my.greenhouse.com/blogs/what-really-happens-after-you-apply-for-a-job)). A post from this week is a better use of your time than one from two months ago, even if the old one is still open. More on Greenhouse in our [Greenhouse guide](${atsPath("greenhouse")}).`,
        },
      ],
    },
    {
      id: "add-a-person",
      title: "Add a person to the application",
      blocks: [
        {
          type: "p",
          text: "Your resume doesn't have to travel alone. After you apply, find the recruiter or hiring manager for the team and send a short note. A referral from someone at the company, even someone you met once, puts a name next to your application.",
        },
        {
          type: "example",
          title: "A note to the hiring manager",
          context: "Made up; sent a day or two after applying",
          text: "Hi Dana, I just applied for the Data Analyst role on your team. I've spent two years building the weekly sales reports for a regional retailer in SQL and Looker, which looks close to what the post describes. If it helps, I'm happy to share a sample dashboard. Thanks, Sam",
          why: "It names the role, gives one proof point that matches the post, and offers something useful without asking for a call.",
        },
        {
          type: "p",
          text: `If a week or two passes with no reply, use one of these [follow-up email templates](${blogPath("follow-up-email-after-applying")}).`,
        },
      ],
    },
    {
      id: "track-and-adjust",
      title: "Track it and change one thing a week",
      blocks: [
        {
          type: "p",
          text:
            "Keep every application on one list with the date, the job link, the version of your resume and any reply. Each week, change one thing (the file, your top lines, the kind of job) and watch whether replies move. If you change everything at once, you won't know what worked. A [free job application tracker template](" +
            blogPath("job-application-tracker-google-sheets") +
            ") for Google Sheets is enough to start.",
        },
        {
          type: "p",
          text: `Otto's [job application tracker](${SEO_PATHS.applicationTracker}) tracks up to ${TRACKER_LIMITS.free.toLocaleString("en-US")} applications with a follow-up reminder for each, on a free account.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "Why am I not getting interviews for jobs I'm qualified for?",
      answer:
        "Being qualified and showing it are different things. The usual gaps: software reads your file badly, your resume describes the skill in different words than the post, or a form answer rejected you before anyone read your resume. Run the four checks above on one job you know you fit.",
    },
    {
      question: "How many applications without a reply means something is wrong?",
      answer:
        "There's no official number. If a few weeks of steady, well-matched applications bring no reply from a person at all, assume something in the four checks is broken and test it before you send more.",
    },
    {
      question: "Do hiring systems reject resumes automatically?",
      answer: `Mostly through form answers: employers can set knockout questions that reject some answers automatically. The resume itself is usually stored and searched, and some systems add AI grades for recruiters. See [how to get past ATS](${blogPath("how-to-get-past-ats")}) for what each maker's docs say.`,
    },
    {
      question: "Does applying early really matter?",
      answer:
        "It can. Greenhouse says most recruiters review applications in the order they arrive, so applying in the first days of a post gives you a better chance of being read before the shortlist fills.",
    },
    {
      question: "Is it my resume or the job market?",
      answer:
        "It can be both, but you can only change one of them. If your file reads cleanly, your lines show results and your resume covers the must-haves, the rest is aim and timing: fewer, better-matched jobs, applied to early, with a person in the loop.",
    },
  ],
  tools: ["resumeChecker", "bulletChecker", "jobMatch"],
  related: [
    "instant-rejection-knockout-questions",
    "how-to-get-past-ats",
    "resume-for-ai-screening",
  ],
};
