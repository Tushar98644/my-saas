import { TRACKER_LIMITS } from "@/config/plans";
import { SEO_PATHS, blogPath } from "../../paths";
import { BLOG_AUTHOR } from "../author";
import type { BlogArticle } from "../types";

export const followUpEmailAfterApplying: BlogArticle = {
  slug: "follow-up-email-after-applying",
  title: "Follow-Up Email After Applying: 3 Templates for No Reply",
  crumb: "Follow-up email after applying",
  description:
    "Three follow-up email templates for a job application with no response, plus a LinkedIn note: when to send each, who gets it, and what never to write.",
  topic: "Applications",
  published: "2026-12-09",
  updated: "2026-12-09",
  author: BLOG_AUTHOR,
  lead: "If you've heard nothing, wait about two weeks after a cold application (about one after a referral), then send one short email to the recruiter or hiring manager. Below are three emails for the first nudge, the second and the close-out, plus a LinkedIn note.",
  top: {
    kind: "template",
    title: "Three follow-up emails and a LinkedIn note",
    intro:
      "Copy the one that fits, fill in the brackets, and keep it this short. Send each one only once.",
    parts: [
      {
        label: "Email 1 subject",
        hint: "About 1 to 2 weeks after applying",
        text: "Following up: [job title] application, [your name]",
      },
      {
        label: "Email 1",
        hint: "The first nudge",
        text: "Hi [name], I applied for the [job title] role on [date] and wanted to check in on the timeline. I'm still very interested, especially in [one specific thing from the post or the team]. In my current role I [one result that matches the job's top requirement]. Happy to send anything else that would help. Thanks, [your name] [phone]",
      },
      {
        label: "Email 2 subject",
        hint: "About 2 to 3 weeks after the first",
        text: "Re: [job title] application",
      },
      {
        label: "Email 2",
        hint: "Reply in the same thread, adding something new",
        text: "Hi [name], a quick follow-up on my application for [job title]. Since I last wrote, I [something new and relevant: a finished project, a certificate, a link to work]. If the role is still open, I'd welcome a short conversation. Thanks again, [your name]",
      },
      {
        label: "Email 3 subject",
        hint: "Your last message for this role",
        text: "Closing the loop: [job title]",
      },
      {
        label: "Email 3",
        hint: "Polite, and leaves the door open",
        text: "Hi [name], I haven't heard back about the [job title] role, so I'll assume it's moved forward without me. I'd still like to be considered for similar roles on [team or company], and I'll keep an eye on your careers page. All the best, [your name]",
      },
      {
        label: "LinkedIn note",
        hint: "Short, sent with a connection request",
        text: "Hi [name], I recently applied for the [job title] role on your team. I've spent [time] doing [the job's core skill], most recently [one result]. Would be glad to connect. [your name]",
      },
    ],
  },
  sections: [
    {
      id: "when-to-send",
      title: "When to send each one",
      blocks: [
        {
          type: "p",
          text: "Career sites mostly agree on timing. Monster suggests following up about a week after applying through a referral and about two weeks after a cold application through a job board, then waiting another one to two weeks before writing again ([Monster](https://www.monster.com/career-advice/article/job-application-process-following-up)). If the post or the confirmation email gives a timeline, wait until it has passed.",
        },
        {
          type: "table",
          caption: "A simple follow-up schedule",
          head: ["When", "What to send", "Why"],
          rows: [
            [
              "Day 0",
              "Nothing, or a short note to the hiring manager if you can find them",
              "Applying early matters more than following up early",
            ],
            ["About day 7 to 14", "Email 1", "Long enough for a first review pass"],
            [
              "About day 21 to 30",
              "Email 2, in the same thread",
              "Adds something new instead of repeating yourself",
            ],
            ["After that", "Email 3, once", "Closes the loop politely, then move on"],
          ],
        },
        {
          type: "p",
          text: "Why not sooner? Greenhouse says most recruiters review applications in the order they arrive ([Greenhouse blog](https://my.greenhouse.com/blogs/what-really-happens-after-you-apply-for-a-job)), so for the first week your application is probably still in the queue.",
        },
      ],
    },
    {
      id: "who-to-send-it-to",
      title: "Who to send it to",
      blocks: [
        {
          type: "ol",
          items: [
            "**The recruiter named on the post** or in your confirmation email. This is the best choice when there is one.",
            "**The hiring manager**, if the post names the team and you can find who leads it on the company site or LinkedIn.",
            "**A general careers inbox**, as a last resort. Put the job title and any job ID in the subject line.",
          ],
        },
        {
          type: "p",
          text: "Write to one person at a time. The same email to five people at the company reads as noise, and they may compare notes.",
        },
      ],
    },
    {
      id: "what-never-to-write",
      title: "What never to write",
      blocks: [
        {
          type: "ul",
          items: [
            "**“Just checking if you got my application.”** They did. Say why you're a fit instead.",
            "**Guilt or pressure:** “I've been waiting three weeks” or “I need an answer by Friday.” If you have a real deadline, such as another offer, say so plainly and kindly.",
            "**Your whole resume again.** One result that matches the job is enough.",
            "**A long message.** If it needs scrolling on a phone, cut it.",
            "**Daily or weekly follow-ups.** Two follow-ups and a close-out are plenty.",
          ],
        },
      ],
    },
    {
      id: "why-silence-is-normal",
      title: "Why silence is normal",
      blocks: [
        {
          type: "p",
          text:
            "Silence usually isn't personal. Indeed lists common reasons employers go quiet: too many applications, hiring schedules that slip, budgets that are delayed and plans that change ([Indeed](https://www.indeed.com/news/releases/ghost-jobs-explained)). Some posts aren't being filled at all; see [how to tell if it's a ghost job](" +
            blogPath("is-it-a-ghost-job") +
            ").",
        },
        {
          type: "p",
          text: "Rejections can also arrive late or never. Some hiring systems let employers hold rejection emails back for days, and many employers never send one.",
        },
      ],
    },
    {
      id: "check-the-status-first",
      title: "Check the status page first",
      blocks: [
        {
          type: "p",
          text: `Before you write, look at the employer's candidate portal if it has one. A status that changed to Inactive or Not selected saves you an email. For what each label means, see [Greenhouse, iCIMS and Taleo status meanings](${blogPath("greenhouse-icims-taleo-application-status")}) or [Workday application status meanings](${blogPath("workday-application-status")}).`,
        },
      ],
    },
    {
      id: "after-an-interview",
      title: "After an interview, it's a different email",
      blocks: [
        {
          type: "p",
          text: `These templates are for applications with no reply. After an interview, send a thank-you note within a day instead, then follow up if the timeline they gave you passes. The free [interview thank-you email](${SEO_PATHS.interviewEmail}) tool writes the first one with you.`,
        },
      ],
    },
    {
      id: "keep-one-list",
      title: "Keep your follow-ups on one list",
      blocks: [
        {
          type: "p",
          text:
            "Follow-ups only work if you remember them. Keep each application with its date, contact and the day your next follow-up is due. A [Google Sheets tracker template](" +
            blogPath("job-application-tracker-google-sheets") +
            ") is enough.",
        },
        {
          type: "p",
          text: `Otto's [job application tracker](${SEO_PATHS.applicationTracker}) tracks up to ${TRACKER_LIMITS.free.toLocaleString("en-US")} applications with a follow-up reminder for each, on a free account, so you can see which ones still need a nudge.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "How long should I wait to follow up on a job application?",
      answer:
        "About two weeks after a cold application, and about one week after a referral, unless the post or the confirmation email gives a timeline. Then wait another one to two weeks before a second follow-up.",
    },
    {
      question: "Is it OK to follow up if the post said “no calls or emails”?",
      answer:
        "Respect it. Follow the instruction for phone calls and the general inbox; a short LinkedIn note to the recruiter is usually the most you should send.",
    },
    {
      question: "Should I follow up by email or phone?",
      answer:
        "Email. It's easy to answer when they have a moment, and it puts your name and the job title in writing. Call only if the post invites it.",
    },
    {
      question: "How many times should I follow up?",
      answer:
        "Two follow-ups and a polite close-out at most. After that, put your time into newer posts.",
    },
    {
      question: "What subject line should I use?",
      answer:
        "Something a recruiter can file in a second: “Following up: [job title] application, [your name].” Include a job ID if the post has one.",
    },
  ],
  tools: ["jobMatch", "resumeChecker"],
  related: [
    "workday-application-status",
    "greenhouse-icims-taleo-application-status",
    "job-application-tracker-google-sheets",
  ],
};
