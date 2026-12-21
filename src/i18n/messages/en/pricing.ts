// The pricing page, plan cards and the price words other pages share (P2). Plan names stay as they are.
export default {
  // src/features/billing/lib/prices.ts and src/features/billing/lib/usage/usage-copy.ts in this language.
  prices: {
    cancelAnytime: "Cancel anytime.",
    perInterval: { week: "a week", month: "a month", "3month": "every 3 months" },
    priceLabel: {
      week: "{price}/week",
      month: "{price}/month",
      "3month": "{price}/3 months",
    },
    trialOffer: "{plan} for {days} days",
    trialHeadline: "Try {offer}",
    trialSentence:
      "{price} for {days} days, then {planPrice} {perInterval}. Cancel anytime before the trial ends.",
    monthly: "{price} a month. Cancel anytime.",
    weekly: "{price} a week. Cancel anytime.",
    threeMonths:
      "{price} every 3 months, about {perMonth} a month. {saved} less than paying monthly.",
    threeMonthsFlat: "{price} every 3 months. Cancel anytime.",
    perPeriod: { month: "a month", trial: "during the trial" },
  },
  // FEATURE_LABELS in src/config/plans.ts.
  features: {
    fix: "line fixes",
    tailor: "tailored versions",
    letter: "cover letters and answers",
    import: "AI reads of an uploaded resume",
    draft: "Build with Otto drafts",
  },
  // Top-up credit, from src/config/topup.ts.
  credit: {
    buys: "{usd} = {list}",
    item: "{count} {label}",
    labels: {
      tailor: "tailored versions",
      letter: "letters",
      fix: "line fixes",
      import: "AI resume reads",
      draft: "Build with Otto drafts",
    },
    each: {
      tailor: "{price} per tailored version",
      letter: "{price} per letter",
      fix: "{price} per line fix",
      import: "{price} per AI resume read",
      draft: "{price} per Build with Otto draft",
    },
    cents: "{cents}¢",
  },
  plans: {
    period: {
      month: { short: "/month", spoken: "per month" },
    },
    free: "free",
  },
  copy: {
    free: {
      summary: "Your closest jobs, and one resume to check and fix.",
      note: "No card needed",
      outcomes: {
        matches: "Your {count} closest job matches, found every day",
        extension: "Your match on any job post, with Otto for Chrome",
        upload: "Upload a resume and see what hiring software reads",
        download: "Download a clean PDF in {formats}",
        tailor: {
          one: "Otto fixes lines and tailors your resume to {count} job a month",
          other: "Otto fixes lines and tailors your resume to {count} jobs a month",
        },
        track: "Track every application, with follow-up reminders",
      },
    },
    pro: {
      summary: "Every job match, and applications filled for you.",
      lead: "Everything in Free, plus:",
      note: "Cancel anytime from your account",
      ai: {
        tailor: "Otto tailors your resume to each job and writes cover letters",
      },
      tools: {
        apply: "Fill with Otto fills in application forms, and Draft with Otto writes the answers",
        links: "The apply link on every job",
        formats: "All {formats} formats, up to {resumes} resumes and Word downloads",
        jobs: "Every match from {open} open jobs, with filters and saved jobs",
        jobsNoCount: "Open jobs matched to your resume, with filters and saved jobs",
      },
    },
    resumes: { one: "{count} resume", other: "{count} resumes" },
    trackedApplications: {
      one: "{count} tracked application",
      other: "{count} tracked applications",
    },
    limit: "{count} {label} {period}",
    // The line under a card's features: "150 tailored versions · 150 letters and messages · 750 line fixes a month".
    quota: {
      free: "{resumes} · {fix} {fixLabel} · {tailor} {tailorLabel} {period} from Otto",
      paid: "{items} {period}",
      item: "{count} {label}",
      letters: "letters and messages",
    },
  },
  faq: {
    trial: {
      question: "How does the Pro trial work?",
      answer:
        "New accounts can try Pro for {days} days, once per person. You add a card at checkout and pay {price} (plus any tax) when the trial starts. When it ends, Pro starts at {priceLabel}. Cancel anytime before the trial ends and you pay nothing more.",
    },
    free: {
      question: "What stays free?",
      answer:
        "Your {matches} closest job matches, your match on job posts with Otto for Chrome, uploading with the basic reader, the recruiter view, editing and fixing by hand, {fix} line fixes and {tailor} tailored versions a month with Otto, {resumes}, the Classic and Compact formats, PDF downloads and up to {applications} with follow-up reminders. No card, no time limit. The full list of job matches with filters, Fill with Otto and Draft with Otto, more line fixes and tailored versions, the rest of Otto's AI help, the other formats, up to {proResumes} resumes, Word downloads and the work-rights check come with Pro. If a paid plan ends, everything you made stays: you can still open, edit and download it.",
    },
    payments: {
      question: "Who handles payments?",
      answer:
        "{merchant}, our merchant of record. They process your payment on their own checkout page, send your receipts and handle sales tax or VAT, and your card statement shows the charge under their name, starting with {prefix}. We never see your full card number.",
    },
    tax: {
      question: "Will I pay tax on top?",
      answer:
        "Depending on where you live, sales tax or VAT may be added at checkout. Prices are in US dollars, and your bank may convert them to your currency.",
    },
    cancel: {
      question: "How do I cancel?",
      answer:
        "From your account page, anytime. You keep your plan until the end of the period you paid for, and you won't be charged again.",
    },
    refund: {
      question: "Can I get a refund?",
      answer:
        "Refund requests are handled by {merchant}, our merchant of record, under its <link>buyer terms</link>. You can also cancel anytime from your account page and you won't be charged again. See our <link>refund policy</link>.",
    },
    limits: {
      question: "What are the limits?",
      free: "Free has {fix} {fixLabel} (summary help counts as one) and {tailor} {tailorLabel} a month, reset at the start of each month, and no other AI help.",
      monthly:
        "Pro limits reset when your plan renews (on the 3-month plan, each month on the day it started): {list}.",
      monthlyItem: "{label}: {pro} on Pro",
      trial: "The {days}-day Pro trial has its own allowance for the whole trial: {list}.",
      trialItem: "{count} {label}",
      kept: "Resumes: {freeResumes} on Free, plus your tailored versions; {proResumes} on Pro and the trial, tailored versions counted. Tracked applications: {freeApplications} on Free, {proApplications} on Pro and the trial.",
      uploads:
        "Uploads always work: on Free, or past the AI reads, the basic reader reads them instead.",
    },
    switch: {
      question: "Can I change how often I pay?",
      answer:
        "Not partway through a period. Cancel from your account page and you keep Pro until the end of the period you paid for. Then pick 1 week, 1 month or 3 months on the pricing page. Everything you made stays.",
    },
    cancelled: {
      question: "What happens to my resumes if I cancel?",
      answer: "Nothing. They stay yours, and you can keep editing and downloading them for free.",
    },
    credit: {
      question: "What if I run out before my plan renews?",
      answer:
        "On {pro} you can add credit from {min} to {maxUsd} at a time, in whole dollars, plus any tax. {buys}: {prices}. Credit is used only once that month's allowance for the feature runs out, or once the AI budget runs out, at the prices shown at the time it's used. It's prepaid and not refundable once used, never expires while your account exists, works only on a paid plan (not Free or the trial), and is removed if you delete your account. A balance holds up to {balance}.",
    },
  },
} as const;
