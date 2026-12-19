// The Pricing page.
export default {
  h1: "Free to browse. Pro to apply.",
  lede: "Reading every job is free, for as long as you like. When you are ready to apply, Pro opens the links, tailors your resume and fills in the forms.",
  free: "Free",
  freeGets: {
    jobs: "Every open job, with its full description",
    pages: "Every company, what jobs pay, and the map",
    fit: "The {count} jobs that fit your resume best",
    resume: {
      one: "{count} saved resume, tailored to {tailor} jobs a month",
      other: "{count} saved resumes, tailored to {tailor} jobs a month",
    },
    track: "A list of every job you applied to",
    tools: "All the free tools, no account needed",
  },
  browse: "Browse jobs",
  per: {
    "2week": "for 2 weeks",
    month: "a month",
    "3month": "for 3 months",
  },
  adds: "Everything in Free, and:",
  proGets: {
    fit: "Every job that fits your resume, not just {count}",
    links: "The apply link on every job, straight to the original post",
    resumes: "{count} resumes a month, each tailored to one job",
    letters: "{count} cover letters and form answers a month",
    forms: "Application forms filled in Chrome; you check and send",
    saved: "Saved jobs, so you can come back to them",
    formats: "All {formats} formats, {resumes} resumes and Word downloads",
  },
  suggested: "Suggested",
  save: "Save {amount}",
  get: "Get Pro for {period}",
  usd: "Prices are in US dollars.",
  questions: "Questions",
  faq: {
    cancel: {
      q: "How do I cancel?",
      a: "From your account page, anytime. You keep your plan until the end of the period you paid for, and you won't be charged again.",
    },
    tax: {
      q: "Will I pay tax on top?",
      a: "Depending on where you live, sales tax or VAT may be added at checkout. Prices are in US dollars, and your bank may convert them to your currency.",
    },
    payments: {
      q: "Who handles payments?",
      a: "{merchant}, our merchant of record. They process your payment on their own checkout page, send your receipts and handle sales tax or VAT, and your card statement shows the charge under their name, starting with {prefix}. We never see your full card number.",
    },
    refund: {
      q: "Can I get a refund?",
      a: "Refund requests are handled by {merchant}, our merchant of record, under its <link>buyer terms</link>. You can also cancel anytime from your account page and you won't be charged again. See our <link>refund policy</link>.",
    },
    change: {
      q: "Can I change how often I pay?",
      a: "Not partway through a period. Cancel from your account page and you keep Pro until the end of the period you paid for, then pick 2 weeks, 1 month or 3 months.",
    },
    resumes: {
      q: "What happens to my resumes if I cancel?",
      a: "Nothing. They stay yours, and you can keep editing and downloading them for free.",
    },
  },
} as const;
