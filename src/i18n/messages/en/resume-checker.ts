// The free resume checker page (/resume-checker) and its tool; each check's own words are in file-checks.ts.
export default {
  meta: {
    title: "Free ATS resume checker, no sign-up",
    description:
      "Free ATS resume checker, no sign-up: upload a PDF or Word resume to see the text hiring software pulls from it and which file checks pass or fail.",
  },
  toolName: "{brand} resume checker",
  eyebrow: "Free. No account, no email",
  title: "Free resume checker:",
  titleEm: "see how hiring software reads your file",
  intro:
    "Upload your resume as a PDF or Word file. The checker pulls out its text the way most hiring software does and runs {count} checks on the file. Each one passes, could be better or needs fixing. No single score.",
  tool: {
    label: "Choose your resume file to check",
    drop: "Drop your resume here, or click to choose it",
    formats: "PDF or Word (.docx), up to {size} and {pages} pages",
    reading: "Checking {name}…",
    kept: "Your file goes to our server so its text can be read, is checked with fixed rules, not AI, and is then thrown away. We don't store it.",
    failed: "Something went wrong checking that file. Try again in a minute.",
    limited: "You've used today's free checks",
    report: {
      title: "What hiring software sees in {name}",
      again: "Check another file",
    },
    builder: {
      title: "Fix what the checker found",
      body: "The free builder reads this file and shows these checks next to your resume. Fix lines by hand or with Otto ({fixes} line fixes a month free), then download a clean PDF. It also shows open jobs that fit this resume, no account needed.",
      cta: "Fix these in the builder",
      failed: "The builder didn't open. Check your connection, then try again.",
    },
  },
  checks: {
    title: "What the checker looks at",
    intro:
      "{count} checks on the file itself, the same ones the builder runs on every upload. Each one says what it found and how to fix it.",
  },
  faqTitle: "Questions about the checker",
  faq: {
    looksAt: {
      question: "What does the checker look at?",
      answer:
        "The file itself: whether hiring software can pull out its text, whether it finds your email and phone number in the main text, not only in a page header or footer, whether it finds clear section headings, and whether columns, tables, text boxes, images or icon characters get in the way. It also looks at your date style, length and bullet points.",
    },
    noScore: {
      question: "Why is there no score?",
      answer:
        "A single number would claim more than a file check knows. Hiring systems each read and rank resumes their own way, so the checker shows you each check and the text it pulled out, and leaves the judging to you. For a match score out of 100 against one job post, with every point shown, use the free job-match check.",
    },
    readText: {
      question: "What is “What software reads”?",
      answer:
        "The text the checker pulled from your file, line by line, in the order it read it. Most hiring systems pull text in much the same way, though real systems differ a little. If something is missing or out of order there, it's worth fixing.",
    },
    stored: {
      question: "Is my file stored?",
      answer:
        "No. Your file goes to our server so its text can be read, is checked with fixed rules, not AI, and is then thrown away. We note only details like its size and page count, to keep the service running. You don't need an account or an email.",
    },
    free: {
      question: "Is it really free?",
      answer:
        "Yes. There's no account, email or card. To keep it free for everyone, one device can check up to {checks} files a day.",
    },
    files: {
      question: "Which files can it read?",
      answer:
        "PDF and Word (.docx) files up to {size} and {pages} pages. A scanned PDF or a photo of a resume has no text for hiring software to read, and the checker tells you so.",
    },
    jobMatch: {
      question: "Does it check my resume against a job post?",
      answer:
        "No, this checks the file. To see which skills a job post names and which your resume shows, use the free <link>job match check</link>.",
    },
    next: {
      question: "What happens after the check?",
      answer:
        "Nothing, unless you want it to. “Fix these in the builder” opens the free builder with your file, where you can fix lines by hand or with Otto and download a clean PDF. Otto also finds jobs that fit your resume every day. See <link>what Pro includes</link>.",
    },
  },
  closing: {
    otto: "Otto the otter, reading a resume",
    title: "Done with your resume? Find jobs that fit it.",
    cta: "See jobs that fit your resume",
    note: "Otto finds jobs that fit your resume every day.",
  },
} as const;
