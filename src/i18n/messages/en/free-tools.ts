// The free tools hub (/free-tools): the tools that need no account, Otto for Chrome and the Otto Jobs connector.
export default {
  meta: {
    title: "Free job search tools, no account needed",
    description:
      "Free tools for your job hunt, with no account: check your resume and its lines, match it to a job post, and get free resume templates and examples.",
    baseDescription:
      "Free tools for your job hunt, with no account: match your resume to a job post, and get free resume templates and full resume examples by job.",
  },
  crumb: "Free tools",
  eyebrow: "No account, no card",
  title: "Free tools for",
  titleEm: "your job hunt",
  intro:
    "Check your resume, test its lines and match it to a job post. The tools on this page work without an account or a card.",
  baseIntro:
    "Match your resume to a job post, and get free resume templates and examples. The tools on this page work without an account or a card.",
  seekersTitle: "For job seekers",
  hiringTitle: "For founders and hiring teams",
  comesWith: "Comes with {pro}",
  tools: {
    resumeChecker: {
      name: "Resume checker",
      text: "Upload your resume to see the text hiring software reads from it, with a plain reason for each problem.",
    },
    bulletChecker: {
      name: "Resume bullet checker",
      text: "Paste your resume lines to see which start weak, lack a number or a result, or run too long.",
    },
    aiResumeCheck: {
      name: "Does my resume sound like AI?",
      text: "Paste your resume to find the words and habits that make it read like a chatbot wrote it, with a reason for each.",
    },
    jobMatch: {
      name: "Job match check",
      text: "Paste your resume and a job post or its link to see which of the post's skills your resume shows.",
    },
    resumeTemplates: {
      name: "Resume templates",
      text: "{freeFormats} download free as PDFs, with no account. The other {proCount} formats come with {pro}.",
    },
    resumeExamples: {
      name: "Resume examples",
      text: "{count} full resume examples by job, each with stronger lines, skills and common mistakes.",
    },
    salaryCalculator: {
      name: "Salary to hourly calculator",
      text: "Turn a salary into an hourly, weekly or monthly wage, or an hourly rate into a salary, with your own hours.",
    },
    resignationLetter: {
      name: "Resignation letter generator",
      text: "Fill in your role, company and last day, pick a tone, and copy a short, polite resignation letter.",
    },
    twoWeeksNotice: {
      name: "Two weeks notice letter",
      text: "Your last day is already set two weeks out: pick a tone and a reason, then copy a short, polite notice letter.",
    },
    noticePeriod: {
      name: "Notice period calculator",
      text: "Enter the day you resign and your notice period to see your last working day and the working days left.",
    },
    interviewEmail: {
      name: "Interview email generator",
      text: "Write a thank-you after an interview, a follow-up when it goes quiet, or a check-in on your application, then copy it.",
    },
    scamCheck: {
      name: "Is this job a scam?",
      text: "Paste a job post or recruiter message to see the red flags fake jobs share, and what to check before you reply.",
    },
    jobPostChecker: {
      name: "Job post checker",
      text: "Paste a job post to see how the experience and skills it asks for compare with similar open jobs.",
    },
    hiringSignals: {
      name: "Hiring signals",
      text: "See which companies are hiring for a role or skill right now, counted from their own careers pages.",
    },
  },
  chrome: {
    title: "Otto for Chrome",
    intro: "Otto checks job posts against your resume, right on the page where you read them.",
    free: "Free: the Otto badge on each job post, the skills match and Save to your board.",
    pro: "With {pro} and {max}: the work-rights check, Fill with Otto, which fills in application forms from your resume, and Draft with Otto, which writes answers to their questions.",
    submit: "Otto never presses Submit. You check every form and send it yourself.",
    account: "Needs a free {brand} account.",
    cta: "Add to Chrome",
    soon: "Coming soon to the Chrome Web Store.",
    newTab: "(opens in a new tab)",
    summary:
      "A Chrome extension that checks job posts against your resume on the page. The badge, the match and Save are free; the work-rights check, Fill with Otto and Draft with Otto come with {pro} and {max}.",
  },
  mcp: {
    title: "Otto Jobs in Claude and ChatGPT",
    intro:
      "Otto Jobs is a free, read-only connector for AI assistants. Ask for open jobs in plain words, and each answer links to the original job post. No sign-in.",
    url: "Server URL",
    claude: {
      one: "Open Settings, then Connectors, and choose “Add custom connector”.",
      two: "Paste the server URL and leave authentication empty.",
      three: "In a chat, turn it on from the + menu, under Connectors.",
      team: "On a Team or Enterprise plan, an Owner adds it.",
    },
    claudeCode: "In Claude Code, run:",
    chatgpt: {
      one: "Open chatgpt.com/plugins, choose +, then “Add custom MCP server”.",
      two: "Paste the server URL and choose no authentication.",
      three: "Choose “Create as a plugin”.",
      plans: "ChatGPT doesn't say which plans allow custom servers.",
    },
    never:
      "It never shows job descriptions: each result names its source and links to the original post.",
    listed: "Listed in",
  },
  faqTitle: "Questions",
  faq: {
    account: {
      question: "Do I need an account for these tools?",
      answer:
        "No. The tools on this page work without an account or a card, except any marked {pro}. Otto for Chrome needs a free account.",
    },
    score: {
      question: "Do the tools give my resume a score?",
      answer:
        "No. Each check gives a plain reason instead of a number out of 100, and none of them can promise an interview.",
    },
    mcp: {
      question: "What does Otto Jobs do in Claude or ChatGPT?",
      answer:
        "It searches the open jobs on Otto by title, skill, company or place, and returns the newest matches with links to the original posts. It's read-only and needs no sign-in.",
    },
  },
} as const;
