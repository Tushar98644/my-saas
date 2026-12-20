// The Tools page. find: other words people search a tool by.
export default {
  h1: "Free tools for your job search",
  lede: "What do you need help with? These {count} tools work with no account, unless one says otherwise.",
  find: "Find a tool",
  findHint: "Find a tool, like scam or hourly pay",
  kinds: "Kinds of tools",
  all: "All",
  found: {
    one: "{count} tool found",
    other: "{count} tools found",
  },
  start: "Start with one of these",
  add: "You add",
  get: "You get",
  none: "No tool matches “{words}”.",
  noneIn: "No tool matches “{words}” in {kind}.",
  lookAll: "Look in all tools",
  tryThese: "Try one of these words:",
  try: {
    resume: "resume",
    pay: "salary",
    letter: "letter",
    scam: "scam",
  },
  showAll: "Show all {count} tools",
  note: {
    account: "Free account",
    accountPro: "Free account, more with Pro",
    pro: "Free, more with Pro",
  },
  group: {
    resume: {
      short: "My resume",
      title: "Get your resume ready",
    },
    job: {
      short: "A job I found",
      title: "Check a job or a company",
    },
    pay: {
      short: "My pay",
      title: "Know your pay",
    },
    apply: {
      short: "Applying",
      title: "Apply and follow up",
    },
    leave: {
      short: "Leaving my job",
      title: "Leave your job well",
    },
  },
  tools: {
    resumeChecker: {
      name: "Resume checker",
      text: "Upload your resume. See the text hiring software reads, and what to fix.",
      find: "ats cv score scan review",
    },
    lineChecker: {
      name: "Resume line checker",
      text: "Paste your lines. See which are weak, vague or too long.",
      find: "bullet points cv sentence grammar",
    },
    aiCheck: {
      name: "Does my resume sound like AI?",
      text: "Paste your resume. See what reads like a chatbot wrote it.",
      find: "chatgpt detector cv robot",
    },
    resumeBuilder: {
      name: "Resume builder",
      text: "Start from a file or a blank page. Download a clean PDF.",
      find: "cv maker create write new",
    },
    resumeTemplates: {
      name: "Resume templates",
      text: "Pick a format. Put your resume in it and download a PDF.",
      find: "cv design layout format",
    },
    resumeExamples: {
      name: "Resume examples",
      text: "Pick your kind of job. Read a full resume and start from it.",
      find: "cv sample ideas",
    },
    jobMatch: {
      name: "Job match check",
      text: "Paste your resume and a job post. See which skills match.",
      find: "keywords ats fit score cv",
    },
    scamCheck: {
      name: "Is this job a scam?",
      text: "Paste a job post or a message. See the warning signs fake jobs share.",
      find: "fake fraud recruiter telegram whatsapp safe",
    },
    jobPostChecker: {
      name: "Job post checker",
      text: "Paste a job post. See how it compares with similar open jobs.",
      find: "requirements experience description",
    },
    whoIsHiring: {
      name: "Who is hiring",
      text: "Name a role or skill in Claude or ChatGPT. See who is hiring.",
      find: "companies employers",
    },
    salaries: {
      name: "Salaries by role",
      text: "Pick a role, level and country. See what open jobs pay.",
      find: "salary wage compare money",
    },
    salaryCalculator: {
      name: "Salary to hourly calculator",
      text: "Enter your pay. See it by hour, day, week, month and year.",
      find: "hourly weekly monthly wage convert rate money",
    },
    extension: {
      name: "Otto for Chrome",
      text: "Open a job post. See your match on it. With Pro, it fills in the form.",
      find: "browser extension autofill application form",
    },
    tracker: {
      name: "Application tracker",
      text: "Add the jobs you applied to. See them all on one board.",
      find: "spreadsheet status list organize",
    },
    interviewEmails: {
      name: "Interview emails",
      text: "Fill in a few details. Copy a thank-you, a follow-up or a check-in.",
      find: "letter message recruiter",
    },
    aiApps: {
      name: "Job search in Claude and ChatGPT",
      text: "Add Otto Jobs to your AI app. Ask it for open jobs.",
      find: "mcp connector assistant",
    },
    resignationLetter: {
      name: "Resignation letter",
      text: "Fill in a few details. Copy a short, polite letter.",
      find: "quit resign leave email",
    },
    twoWeeksNotice: {
      name: "Two weeks notice letter",
      text: "Fill in a few details. Copy a letter that gives two weeks notice.",
      find: "quit resign leave email",
    },
    noticePeriod: {
      name: "Notice period calculator",
      text: "Enter the day you resign. See your last working day.",
      find: "quit resign leave date",
    },
  },
  lead: {
    resumeChecker: {
      add: "Your resume, as a PDF or Word file",
      get: "13 checks, what to fix, and the text hiring software reads",
      action: "Check my resume",
    },
    jobMatch: {
      add: "Your resume and a job post",
      get: "A score out of 100, and the skills to add",
      action: "Check my match",
    },
    scamCheck: {
      add: "A job post, an offer or a message",
      get: "The red flags in it, and what to check next",
      action: "Check for a scam",
    },
  },
  preview: {
    resume: {
      readable: "Text is readable",
      email: "Email address found",
      column: "Single column",
      short: "Very little text",
    },
    match: {
      score: "<b>{score}</b> out of 100",
      must: "Must-have skills",
      found: "{count} of {total} found",
      add: "Add Copywriting, if you’ve used it",
    },
    scam: {
      text: "You have been hired, <b>no interview needed</b>. Contact our HR manager <b>on Telegram</b>. We will <b>send you a check</b> to buy equipment.",
      flags: "3 red flags",
    },
  },
  ai: {
    pick: "Your app",
    copy: "Copy",
    copied: "Copied",
    cantCopy: "Couldn't copy",
    selectText: "Select the text in the box and copy it from there.",
    example: "An example",
    ask: "Find remote nursing jobs in Canada",
    answer: "Here are 3 open jobs.",
    place: "Remote, Canada",
    open: "Open the job",
    jobs: {
      one: "Registered nurse",
      two: "Telehealth nurse",
      three: "Nurse case manager",
    },
  },
} as const;
