// The blog's words around the articles. A language publishes its blog once it also has translated articles
// (docs/blog-translation.md); the articles themselves are in src/lib/seo-pages/blog/articles/<locale>/.
export default {
  crumb: "Blog",
  // The index's search title and description, as BLOG_INDEX_PAGE has them in English.
  meta: {
    title: "Job search guides, templates and checklists",
    description:
      "Practical guides to resumes, applications and interviews from the {brand} team. Each starts with a template, checklist or tool to use today.",
  },
  index: {
    eyebrow: "Blog",
    title: "Job search guides",
    titleEm: "with something to use today.",
    intro:
      "Plain, practical guides to resumes, applications and interviews. Each one starts with a template, checklist or tool you can put to work right away.",
    latest: "Latest",
    read: "Read the guide",
    allTitle: "All articles",
    moreTitle: "More guides",
    feed: "RSS feed",
  },
  article: {
    byline: "By the {brand} team",
    updated: "Updated {date}",
    readTime: "{minutes} min read",
    contents: "On this page",
    top: "Template",
    checklist: "Checklist",
    copy: "Copy template",
    copied: "Copied",
    copyWhat: "template",
    copyFailed: "Couldn't copy",
    copyFailedHint: "Select the text in the box and copy it from there.",
    example: "Example",
    why: "Why it works",
    toolsTitle: "Try it with Otto",
    faqTitle: "Questions people ask",
    relatedTitle: "Keep reading",
  },
  // Otto's tools as an article's cards show them (src/lib/seo-pages/blog/tools.ts), each as its own page describes it.
  tools: {
    resumeChecker: {
      title: "Resume checker",
      text: "Upload a PDF or Word resume to see the text hiring software pulls from it and which file checks pass. No account needed.",
    },
    jobMatch: {
      title: "Job match check",
      text: "Paste your resume and a job post to see which skills the post names and which ones your resume shows.",
    },
    bulletChecker: {
      title: "Resume bullet checker",
      text: "Paste your resume lines to see which start weak, miss a result or lean on stock phrases.",
    },
    aiResumeCheck: {
      title: "AI resume check",
      text: "Paste your resume to see which lines read like stock AI writing and how to make them sound like you.",
    },
    scamCheck: {
      title: "Job scam checker",
      text: "Paste a job post or message to see the warning signs of a fake job before you reply.",
    },
  },
  freeTools: {
    title: "From the blog",
    text: "Practical guides from the {brand} team, each with a template or checklist you can copy.",
    all: "All articles",
  },
} as const;
