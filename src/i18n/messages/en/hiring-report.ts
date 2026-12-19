// The startup hiring report's words. English only, like the blog: translating this namespace would publish the report in that language.
export default {
  crumb: "Startup hiring report",
  meta: {
    title: "Startup hiring report: {month}",
    description: {
      one: "{jobs} open jobs at {count} startup on {date}: roles, cities, remote share, seniority and the startups hiring most, from Otto's daily job data.",
      other:
        "{jobs} open jobs at {count} startups on {date}: roles, cities, remote share, seniority and the startups hiring most, from Otto's daily job data.",
    },
    descriptionNone:
      "Open startup jobs by role, city, country, seniority and remote share, and the startups hiring most, rebuilt every day from each startup's own job board.",
  },
  intro: {
    eyebrow: "Data report",
    title: "Startup hiring report,",
    text: {
      one: "Every open job Otto reads from {count} startup job board, counted on {date}. The tables are rebuilt every day from the same jobs as Otto's startup jobs pages.",
      other:
        "Every open job Otto reads from {count} startup job boards, counted on {date}. The tables are rebuilt every day from the same jobs as Otto's startup jobs pages.",
    },
    none: "Otto's count of open startup jobs, rebuilt every day from each startup's own job board. The numbers can't be read right now. Please check back soon.",
    asOf: "Data as of {date}",
  },
  stats: {
    label: "The report at a glance",
    jobs: "Open startup jobs",
    companies: "Startups hiring",
    remote: "Remote",
    newWeek: "Posted in the last 7 days",
  },
  findings: {
    title: "Key findings",
    family: {
      one: "{family} is the largest role family at startups, with {count} open job: {percent}% of the total.",
      other:
        "{family} is the largest role family at startups, with {count} open jobs: {percent}% of the total.",
    },
    remote:
      "{percent}% of startup jobs are remote, against {others}% at the other companies Otto reads.",
    yc: {
      one: "Y Combinator companies post {percent}% of startup jobs: {jobs} jobs at {count} company.",
      other:
        "Y Combinator companies post {percent}% of startup jobs: {jobs} jobs at {count} companies.",
    },
    city: {
      one: "{city} has the most startup jobs of any city, with {count} open job.",
      other: "{city} has the most startup jobs of any city, with {count} open jobs.",
    },
    company: "{company} has the most open roles of any startup: {count}.",
    newWeek: {
      one: "{count} startup job ({percent}%) was posted in the last 7 days.",
      other: "{count} startup jobs ({percent}%) were posted in the last 7 days.",
    },
  },
  columns: {
    rank: "Rank",
    startup: "Startup",
    group: "Group",
    role: "Role",
    city: "City",
    country: "Country",
    level: "Seniority",
    jobs: "Open jobs",
    companies: "Companies",
    share: "Share of startup jobs",
    measure: "Measure",
    startups: "Startups",
    others: "Other companies",
  },
  yc: {
    title: "Y Combinator and other startups",
    yc: "Y Combinator startups",
    other: "Other startups",
    batch: "YC {batch}",
  },
  companies: {
    title: { one: "The startup hiring the most", other: "The {count} startups hiring the most" },
    // The company page counts every board and feed under the name, so it can show a few more (Harvey: 225 there, 221
    // here, 2026-12-16).
    intro:
      "Open jobs at each startup, from its own careers page, counted once per role. Each name links to the startup's company page, which also counts its jobs on public job boards, so it can show a few more.",
  },
  families: {
    title: "Startup jobs by role",
    intro:
      "The role family comes from each job's title. {count} jobs fit no family, so the shares add up to less than 100%.",
    introAll: "The role family comes from each job's title.",
  },
  cities: {
    title: "Top cities for startup jobs",
    intro:
      "By the first city a job's location names. {percent}% of startup jobs name a city: remote jobs often name none, so these shares add up to less than 100%.",
  },
  countries: {
    title: "Top countries for startup jobs",
    intro: "The countries of those cities, on the same base: every open startup job.",
  },
  levels: {
    title: "Seniority",
    intro:
      "Read from words in the job title, such as Senior, Staff, Junior or Intern. A title with none of them counts as mid-level or not stated.",
    names: {
      intern: "Intern",
      junior: "Junior and entry level",
      mid: "Mid-level or not stated",
      senior: "Senior",
      lead: "Staff, lead and manager",
      director: "Director and above",
    },
  },
  compare: {
    title: "Startups and other companies",
    intro:
      "The same counts for every other employer Otto reads: mostly larger companies' own career sites, such as Workday sites, and public job feeds. Shares are of each group's own open jobs.",
    jobs: "Open jobs",
    companies: "Companies hiring",
    remote: "Remote",
    newWeek: "Posted in the last 7 days",
    family: "{family} roles",
  },
  method: {
    title: "How these numbers are made",
    source: {
      title: "Source",
      text: "Otto Sensei's job index: open jobs read every day from employers' own job boards (Ashby, Greenhouse, Lever, Workday and other hiring systems) and public job feeds.",
    },
    startup: {
      title: "What counts as a startup",
      text: "A company on Otto's startup list, whose job boards come from Y Combinator's public company list (active companies of 1,000 people or fewer), the public portfolio pages of accelerators and venture investors, and company job boards found in Common Crawl with 150 open jobs or fewer and at least a quarter of roles in engineering, data, design or product. Schools, hospitals, governments, agencies, banks, funds and about 500 public or large employers are left out by name. Every other employer counts as another company.",
    },
    window: {
      title: "The 90-day rule",
      text: "A job counts while it is still open on its board and was posted, or first read by Otto, in the last 90 days, whichever date is earlier. A closed job leaves the count the day its post comes down.",
    },
    dedupe: {
      title: "Each job once",
      text: "A role a company lists for several cities on one board counts as one opening, under its newest post. General applications, such as a talent pool, are left out, and so is one aggregator feed that Otto's public pages don't show.",
    },
    fields: {
      title: "What each column means",
      text: "Role family and seniority come from the job title. City and country come from the first city the location names, matched to GeoNames. Remote means the post marks the job as remote. Companies are counted by the name on their posts.",
    },
    limits: {
      title: "Limits",
      text: "This is Otto's sample, not every startup job in the world. It counts open job posts, not hires, and a startup that hires through a board Otto doesn't read is missing. Startups with many open jobs weigh more than small ones.",
    },
  },
  cite: {
    title: "Cite this report",
    text: "You're welcome to quote, chart and republish these numbers with a link to this page. Please give the date, since the numbers change every day.",
    citation: "{brand}, “Startup hiring report, {month}”, data as of {date}. {url}",
    label: "Suggested citation",
    copy: "Copy citation",
    copied: "Copied",
    copyWhat: "citation",
    csv: "Download the tables (CSV)",
    csvNote: "Every table on this page, rebuilt daily.",
  },
  more: {
    title: "Find the jobs behind the numbers",
    startupJobs: "Startup jobs",
    startupJobsText: "Every open startup job, by role, city, remote and Y Combinator.",
    companies: "Companies hiring",
    companiesText: "Every company with open jobs, and how each one hires.",
    guide: "How to find startup jobs",
    guideText: "Where startups post jobs, and how to search their boards directly.",
  },
  link: "See the startup hiring report",
} as const;
