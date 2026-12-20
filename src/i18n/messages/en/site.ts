// Header, footer, navigation, the language picker and the 404 page (P2).
export default {
  nav: {
    label: "Main",
    jobs: "Jobs",
    companies: "Companies",
    salaries: "Salaries",
    map: "Map",
    tools: "Tools",
    pricing: "Pricing",
    signIn: "Sign in",
    dashboard: "Dashboard",
    menu: "Menu",
  },
  checkMyResume: "Add my resume",
  // At the end of every tool's page: three more tools, then the way back to all of them.
  moreTools: { title: "More tools", all: "See all tools" },
  footer: {
    label: "Footer",
    groups: {
      product: "Product",
      legal: "Legal",
    },
    links: {
      resumeBuilder: "Resume builder",
      jobMatch: "Job match check",
      freeTools: "Free tools",
      applicationTracker: "Application tracker",
      pricing: "Pricing",
      resumeExamples: "Resume examples",
      resumeTemplates: "Resume templates",
      atsGuides: "ATS guides",
      comparisons: "Comparisons",
      blog: "Blog",
      jobLists: "Jobs by role and place",
      startupJobs: "Startup jobs",
      hiringReport: "Startup hiring report",
      students: "For students",
      privacy: "Privacy",
      terms: "Terms",
      refunds: "Refunds",
      acceptableUse: "Acceptable use",
    },
    payments: "Payments by {merchant}",
    language: "Language",
  },
  // Shown on an English page to a browser set to this language, in this language.
  languageHint: {
    text: "This page is also in English.",
    link: "Read it in English",
    dismiss: "Dismiss",
  },
  notFound: {
    title: "Page not found",
    otto: "Otto the otter, looking worried",
    text: "I looked everywhere, but this page isn't here. The link may be old or mistyped.",
    home: "Go to the home page",
  },
} as const;
