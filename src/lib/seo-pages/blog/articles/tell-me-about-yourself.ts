import { SEO_PATHS } from "../../paths";
import { BLOG_AUTHOR } from "../author";
import type { BlogArticle } from "../types";

export const tellMeAboutYourself: BlogArticle = {
  slug: "tell-me-about-yourself",
  title: "How to answer “Tell me about yourself” (with a template)",
  crumb: "Tell me about yourself",
  description:
    "Answer “Tell me about yourself” with a present, past, future template. Copy it, then see examples for new grads, career switchers and experienced hires.",
  topic: "Interviews",
  published: "2026-12-01",
  updated: "2026-12-01",
  author: BLOG_AUTHOR,
  lead: "It's often the first question in an interview, and the easiest one to ramble through. A strong answer is short: who you are at work now, how you got here, and why you want this job.",
  top: {
    kind: "template",
    title: "The present, past, future template",
    intro:
      "Fill in the brackets with your own facts, then say it out loud. Aim for about a minute.",
    parts: [
      {
        label: "Present",
        hint: "Where you are now",
        text: "I'm a [your role or field] at [company or kind of team], where I [the main thing you do]. Recently, I [one result or project, with a real number if you have one].",
      },
      {
        label: "Past",
        hint: "How you got here",
        text: "Before that, I [earlier job, degree or path], where I [the skill or experience this job needs most]. That's where I learned [what it taught you that matters here].",
      },
      {
        label: "Future",
        hint: "Why this job",
        text: "Now I'm looking for [the kind of role you want] because [your real reason]. This role stood out because [something specific from the job post or the company], and I'd bring [the strength that fits it].",
      },
    ],
  },
  sections: [
    {
      id: "what-they-want",
      title: "What the interviewer wants to hear",
      blocks: [
        {
          type: "p",
          text: "The question sounds wide open, but the interviewer isn't asking for your life story. They're usually listening for three things:",
        },
        {
          type: "ul",
          items: [
            "**A quick summary of your background**, so they know which parts of your experience to ask about next.",
            "**How you communicate**: whether you can explain yourself clearly and briefly, without notes.",
            "**Why you're here**: what you want next, and whether it lines up with this job.",
          ],
        },
        {
          type: "p",
          text: "The same question comes in other forms: “Walk me through your resume,” “Tell me a bit about your background” or simply “Introduce yourself.” The template works for all of them.",
        },
      ],
    },
    {
      id: "how-to-fill-it-in",
      title: "How to fill in the template",
      blocks: [
        {
          type: "ol",
          items: [
            `**Start from the job post.** Pick the two or three things it asks for most, and make sure your answer touches at least one of them. The free [job match check](${SEO_PATHS.jobMatch}) lists the skills a post names and which ones your resume shows.`,
            "**Choose one proof point.** A project, result or moment that shows the skill they need most. Use a real number if you have one. If you don't, describe the scope instead, such as who used your work or how many people you worked with.",
            "**Write it out, then cut.** Read it aloud with a timer. If it runs well past a minute, shorten the past part first; it's usually the easiest to trim.",
            "**Learn the beats, not the words.** Remember the three parts and your proof point, then say it in your own words each time.",
            "**End on this job.** Finish with why you want this role. It gives the interviewer an easy next question.",
          ],
        },
        {
          type: "table",
          caption: "What goes in each part",
          head: ["Part", "What to say", "Length"],
          rows: [
            [
              "Present",
              "Your current role or studies, and one recent result",
              "Two or three sentences",
            ],
            ["Past", "The experience that led here and fits this job", "Two or three sentences"],
            ["Future", "What you want next, and why this role", "One or two sentences"],
          ],
        },
        {
          type: "p",
          text: "**New to the workforce?** Your present can be your degree, a capstone project, an internship or a part-time job. **Changing careers?** Use the past to name the skills that carry over, and the future to explain the move.",
        },
      ],
    },
    {
      id: "examples",
      title: "Example answers",
      blocks: [
        {
          type: "note",
          text: "The people and details in these examples are made up. Borrow the shape and the tone, then swap in your own facts.",
        },
        {
          type: "example",
          title: "New grad",
          context: "Applying for a junior data analyst role",
          text: "I just graduated with a degree in economics, and the part I enjoyed most was working with data. For my senior project, I cleaned three years of my city's bike-share trip data with SQL and Python and built a dashboard showing which stations ran out of bikes first. Before that, I interned in my university's admissions office, where I automated a weekly enrollment report in Excel that used to take a staff member most of a morning. That's when I realized I like turning messy data into something people actually use. Now I'm looking for a junior analyst role where I can do that full time, and this one stood out because your team builds the reports your operations staff use every day.",
          why: "It leads with a real project instead of adjectives, names the tools the job asks for, and ends on what this team does.",
        },
        {
          type: "example",
          title: "Career switcher",
          context: "A teacher moving into customer success",
          text: "I've taught high school science for six years, and the part of the job I'm best at is helping people get comfortable with something new. Last year I led my department's move to a new learning platform: I trained 14 teachers, wrote the how-to guides and answered their questions through the first semester. Before teaching, I worked in retail, so I've spent time on the customer side too. I'm moving into customer success because onboarding people and spotting where they get stuck is the work I've enjoyed most. Your role caught my eye because it's focused on onboarding schools, where both sides of my background are useful.",
          why: "It names the switch early and backs it with one example of the skill the new job needs most. The retail line adds customer experience in a single sentence.",
        },
        {
          type: "example",
          title: "Experienced hire",
          context: "A senior backend engineer",
          text: "I'm a backend engineer with eight years of experience, most recently at a payments company, where I lead a team of four that owns our checkout API. The project I'm proudest of there was moving our payment retries to a queue, which stopped the duplicate charges we used to see during outages and made on-call much quieter. Before that, I spent three years at an agency building APIs for clients in very different industries, which taught me to learn a new domain quickly. Now I'm looking for a senior role where I can own a system end to end and mentor other engineers. I'm interested in this team because you're rebuilding your billing platform, which is close to what I've been doing.",
          why: "It gives the scope in one line, proves it with one project and its result, then ties past work to what this team is building now.",
        },
      ],
    },
    {
      id: "mistakes",
      title: "Common mistakes to avoid",
      blocks: [
        {
          type: "ul",
          items: [
            "**Reading your resume back to them.** They've seen it. Pick the parts that matter for this job and connect them.",
            "**Starting at the very beginning.** Start with where you are now, and go back only as far as it helps.",
            "**Getting too personal.** Keep it about work. A short personal note is fine if it ties to the job, but skip family, health, religion and other private details.",
            "**Staying vague.** “I'm a hard worker and a team player” tells them little. One specific example says more than a list of adjectives.",
            "**Running long.** If you're past two minutes, wrap up and let them ask. They'll follow up on what interests them.",
            "**Using one answer for every job.** Keep the structure, but change the proof point and the “why this role” part for each interview.",
            "**Leaving out why you want this job.** Without the last part, the answer just stops. With it, the interviewer knows where to go next.",
          ],
        },
      ],
    },
    {
      id: "adjust-it",
      title: "Adjust it for who's asking",
      blocks: [
        {
          type: "ul",
          items: [
            "**Recruiter phone screen:** keep it shorter, and be clear about the kind of role you want. A recruiter is often checking basic fit before you meet the team.",
            "**Hiring manager:** spend more of your minute on results and how you work with other people.",
            "**Technical interviewer:** add a little more detail about the tools and systems you've worked on, since that's where they're likely to dig in.",
            "**Panel:** say it to the whole room, and keep it as short as you would for one person.",
            "**A gap or a layoff:** if it comes up, say it in one plain sentence and move on. For example: “My role was cut in a reorganization in March, and since then I've been finishing a certificate in project management.”",
          ],
        },
      ],
    },
    {
      id: "practice",
      title: "Practice it out loud",
      blocks: [
        {
          type: "p",
          text: "Say your answer out loud a few times before the interview, to a friend or into your phone's voice recorder. Listen for filler words, for the part that runs long, and for whether your last sentence clearly connects you to the job.",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Before you practice, paste the job post and your resume into the free job match check. It shows which skills the post names, so your proof point can be one of them.",
        },
        {
          type: "p",
          text: `Still sending applications? Make sure your resume tells the same story your answer does, since the interviewer will often have it in front of them. The free [resume checker](${SEO_PATHS.resumeChecker}) shows the text hiring software pulls from your file, so you can check it reads the way you expect.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "How long should my answer to “Tell me about yourself” be?",
      answer:
        "About a minute is a good target, and try not to go past two. That's enough to cover the present, past and future with one example, and short enough that the interviewer can ask about what interests them.",
    },
    {
      question: "Should I talk about my personal life?",
      answer:
        "Mostly no. Keep it about your work and this job. A short personal detail is fine if it connects to the role, like a hobby that relates to the product, but skip family, health, religion and other private details.",
    },
    {
      question: "Is “Walk me through your resume” the same question?",
      answer:
        "Nearly. Use the same present, past and future structure, and follow the order of your resume a little more closely. Still pick the parts that matter for this job instead of covering every line.",
    },
    {
      question: "What if I don't have much work experience?",
      answer:
        "Lead with what you have done: a degree, projects, internships, volunteering or part-time work. Pick one and say what you did and what came of it. Then say what you want to do in this role and why it appeals to you.",
    },
    {
      question: "How do I explain a career change in my answer?",
      answer:
        "Name the change in one sentence, then connect your past work to the new role with one or two skills that carry over, backed by an example. End with why you're making the move now and why this job fits.",
    },
    {
      question: "Should I memorize my answer word for word?",
      answer:
        "No. Memorize the three parts and your main example, then practice out loud until you can say it naturally. A word-for-word script often sounds rehearsed, and one forgotten line can throw you off.",
    },
  ],
  tools: ["jobMatch", "resumeChecker", "bulletChecker"],
  related: [],
};
