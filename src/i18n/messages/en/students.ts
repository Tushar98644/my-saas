// The students and new grads page (/students): what Otto's Free plan gives them, and a note for career centres.
// Every number comes from src/config/plans.ts through its {placeholder}.
export default {
  meta: {
    title: "Free job search tools for students and new grads",
    description:
      "Free job search tools for students and new grads: an ATS resume check with no sign-up, {matches} job matches a day, {tailor} tailored resumes a month and a tracker.",
  },
  crumb: "Students",
  eyebrow: "For students and new grads",
  title: "Free job search tools for students",
  titleEm: "and new grads",
  intro:
    "Check how hiring software reads your resume, see jobs that fit it, tailor it to a job post and track what you send. Free to start, with no card and no time limit.",
  action: "Add my resume",
  actionNote: "The resume check needs no account. The rest needs a free account.",
  toolsTitle: "What you get free",
  noAccount: "No account",
  freeAccount: "Free account",
  tools: {
    checker: {
      title: "ATS resume check",
      text: "Upload a PDF or Word resume to see the text hiring software pulls from it and which file checks pass or fail.",
    },
    jobs: {
      title: "Jobs matched to your resume",
      text: "Your {matches} closest job matches every day, one card at a time. Swipe right to keep a job, left to pass, and Otto learns what to skip.",
    },
    tailor: {
      title: "Your resume, tailored to a job",
      text: "Otto fixes weak lines and tailors your resume to a job post, using only facts you give him: {tailor} tailored versions and {fix} line fixes a month.",
    },
    tracker: {
      title: "Application tracker",
      text: "Keep every application on one board, with the resume you sent, follow-up reminders and interview dates.",
    },
    templates: {
      title: "Resume templates",
      text: "{freeFormats} download free as PDFs: one column of real text that hiring software can read.",
    },
    example: {
      title: "New grad resume example",
      text: "A full one-page resume for a first job, built on projects and an internship, with the mistakes to skip.",
    },
  },
  centres: {
    title: "For career centres",
    intro:
      "You're welcome to link to this page from your career tools page, or to recommend {brand} to your students. It's free for students to start, with no card and no time limit.",
    blurbTitle: "A short description to copy",
    blurbHint: "Paste it into your tools page as it is, or change it to fit.",
    blurb:
      "{brand} ({url}) has free job search tools for students and new grads. Check how hiring software reads your resume without an account, then sign up free to see jobs matched to your resume each day, tailor your resume to a job and track your applications.",
    contact: "Questions, or something your students need? Write to <link>{email}</link>.",
  },
  faqTitle: "Questions from students",
  faq: {
    free: {
      question: "Is it really free for students?",
      answer:
        "Yes. The Free plan costs nothing, needs no card and has no time limit. It includes the resume check, {matches} job matches a day, {tailor} tailored versions and {fix} line fixes a month, {resumes} resume and the application tracker. {pro} adds every match and more help from Otto, only if you want it.",
    },
    account: {
      question: "Do I need an account?",
      answer:
        "Not for the resume check: upload your file and see what hiring software reads, with no account or email. Job matches, tailoring and the tracker need a free account, so Otto can keep your resume and your applications.",
    },
    internships: {
      question: "Does it work for internships and first jobs?",
      answer:
        "Yes. Otto reads the level of each job, internships included. Set Level to Internship or Entry level on your Looking for card to see those jobs. The <link>new grad resume example</link> shows a resume built on projects and an internship.",
    },
    data: {
      question: "What happens to my resume and data?",
      answer:
        "The resume check reads your file and then throws it away. With an account, your resume and applications are kept so you can edit and track them, and you can delete your account and everything saved with it at any time. The <link>privacy policy</link> has the details.",
    },
  },
  closing: {
    title: "Start with your resume.",
    otto: "Otto reading a resume",
    note: "Free, with no card. The resume check works without an account.",
  },
} as const;
