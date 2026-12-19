// The job match page around the tool (P2); the tool's own words are in match-check.ts.
export default {
  meta: {
    title: "Free resume checker with job description",
    description:
      "Free resume checker with a job description: paste your resume and a job post or its link to see which skills it names, which you show and what's missing.",
  },
  toolName: "{brand} job match check",
  eyebrow: "Free, no sign-in",
  title: "Does your resume",
  titleEm: "match this job?",
  intro:
    "See which skills the post names, where your resume shows each one, and what's missing, with a score out of 100 that shows every point.",
  faqTitle: "What the check does",
  faq: {
    looksFor: {
      question: "What does the check look for?",
      answer:
        "The skills, tools, licences and languages the post names, from about {known} that Otto knows, such as Python, Figma, Salesforce, BLS or fluent Spanish. He looks for each one in your resume and shows you the line it's in.",
    },
    mustHaves: {
      question: "How does it tell must-haves from nice-to-haves?",
      answer:
        "From the post's own headings and words. A skill under “Requirements” or “What you'll need”, or next to “required” or “must”, is a must-have. One under “Nice to have”, or next to “a plus” or “preferred”, is a nice-to-have. When a post doesn't say, Otto doesn't guess.",
    },
    score: {
      question: "How is the score worked out?",
      answer:
        "From checks you can see. Must-have skills found are worth 40 points, found skills shown in a line about your work 15, nice-to-haves 10, the job title 10, years and degree 10, a file hiring software can read 10, and the place or work type 5. A part counts only when Otto can judge it: no file to check, or a post that names no place, and that part is left out and the rest is scaled to 100. Under the score, each change that would raise it shows the points it adds.",
    },
    meaning: {
      question: "What doesn't it check?",
      answer:
        "Meaning. It matches the post's words, so “led a team of five” won't count as “leadership”. It reads years and degrees only when the post asks plainly, like “5+ years” or “Bachelor's degree”, and it can't judge how good your work was. Real recruiters read for all of it.",
    },
    listed: {
      question: "What does “Listed, not shown” mean?",
      answer:
        "The skill is in a list, such as your skills section or headline, but no line about your work says where you used it. Recruiters look for that, so “Rebuilt the billing service in Go” says more than “Go” in a list.",
    },
    stored: {
      question: "Is my resume stored?",
      answer:
        "No. Pasted text is checked in your browser and never leaves it. An uploaded file goes to our server so its text can be read, the way hiring software reads it, and is then thrown away. A job link goes to our server too, which opens the post and sends its text back. You don't need an account.",
    },
    tailoring: {
      question: "How is this different from tailoring?",
      answer:
        "This check shows what's already there. Tailoring goes further: Otto reads the post for meaning, puts your best lines for the job first, writes a summary for it and helps you add lines for what's missing, from facts you give him, in a tailored copy. See <link>what each plan includes</link>.",
    },
  },
  closing: {
    otto: "Otto the otter, reading a resume",
    title: "See your match on any job post.",
    cta: "Add Otto to Chrome",
    note: "The extension shows your match on any job post and fills in the application.",
  },
} as const;
