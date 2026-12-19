// What search engines and shared links show for the job board's pages.
export default {
  jobs: {
    title: "Find open jobs that match your resume",
    description:
      "Search open jobs by title, place and pay, and see which ones fit your resume. Otto tailors your resume and fills in the application. Free to start.",
  },
  companies: {
    title: "Companies hiring now, and what they pay",
    description:
      "See which companies are hiring right now, for what kind of work, where and what they pay. Open a company for all its jobs and how fast it hires.",
  },
  company: { title: "Company jobs" },
  map: {
    title: "Job map: open jobs by city",
    description:
      "Turn the globe and see how many jobs are open in each city, who is hiring there and what they usually pay. Filter by role, level or remote work.",
  },
  city: {
    title: "Jobs in {city}: who is hiring now",
    description:
      "Open jobs in {city}: the companies hiring, what they pay, and the newest posts first. Filter by kind of work, level, or remote and hybrid.",
  },
  salaries: {
    title: "Salaries: what open jobs pay now",
    description:
      "Look up what a job pays by title and place, from the pay that companies post on their open jobs. See the middle pay, the range and each level.",
  },
  pricing: {
    title: "Pricing: free to browse, Pro to apply",
    description:
      "Read every open job for free. Pro opens the apply links, tailors your resume to each job and fills in the forms. Pay for two weeks, a month or three.",
  },
  extension: {
    title: "Chrome extension that fills in job forms",
    description:
      "Otto for Chrome fills in job application forms from your resume, on the company's own site. You check every answer and press submit yourself.",
  },
} as const;
