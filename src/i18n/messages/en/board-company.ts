// One company's page, and the facts about a company shown beside its jobs.
export default {
  allCompanies: "All companies",
  breadcrumb: "Breadcrumb",
  thisCompany: "this company",
  showOnly: "Show only {name}",
  openJobs: {
    one: "Open job",
    other: "Open jobs",
  },
  newMonth: "New in 30 days",
  usualPay: "Usual pay",
  speed: {
    title: "How fast they hire",
    none: "No new jobs in the last 30 days.",
    one: "1 new job, posted this week.",
    month: {
      one: "<b>{count}</b> new job in the last 30 days.",
      other: "<b>{count}</b> new jobs in the last 30 days.",
    },
    week: {
      one: "<b>{count}</b> new job in the last 30 days, <b>{week}</b> of them this week.",
      other: "<b>{count}</b> new jobs in the last 30 days, <b>{week}</b> of them this week.",
    },
    start: "30 days ago",
    today: "Today",
  },
  workplaces: "Remote or on-site",
  pay: {
    title: "What they pay",
    few: "Too few of these jobs post pay to give a fair number.",
    middle: "a year, the middle of their posts",
    half: "Half of them pay between <b>{low}</b> and <b>{high}</b>.",
    from: {
      one: "From the {count} job that lists pay in {currency}.",
      other: "From the {count} jobs that list pay in {currency}.",
    },
    fromAll: {
      one: "From {count} job, in {currency}.",
      other: "From all {count} jobs, in {currency}.",
    },
  },
  website: "Website",
  founders: {
    title: "Founders",
    know: {
      one: "We know of {count} founder of {company}. There may be more.",
      other: "We know of {count} founders of {company}. There may be more.",
    },
    see: {
      one: "See this founder",
      other: "See these founders",
    },
    pro: "Founder details are on Pro.",
    loading: "Loading…",
    on: "{name} on {site}",
    profile: "Profile",
  },
  hires: {
    city: "Hiring in {place}.",
    country: "Hiring in {place}.",
    countries: {
      one: "Hiring in {count} country, {place}.",
      other: "Hiring in {count} countries, most of all in {place}.",
    },
    two: "Hiring in {first} and {second}.",
    more: "Hiring in {first}, {second} and other cities.",
    remote: "Every job is remote.",
    onsite: "Every job is on-site.",
  },
  similar: "Companies with similar jobs",
  hireFor: "What they hire for",
  hireWhere: "Where they hire",
  levels: "Levels",
  gone: {
    title: "No open jobs here right now",
    text: "This company has no open jobs on Otto today, or its address has changed. Others are hiring for the same kinds of work.",
    companies: "See who is hiring",
  },
  browse: "Browse all jobs",
  ofAll: {
    one: "<b>{shown}</b> of {count} job",
    other: "<b>{shown}</b> of {count} jobs",
  },
  findLabel: "Search jobs at {company}",
  find: "Search these jobs",
  failed: "The jobs didn't load. Reload the page to try again.",
  none: {
    words: "No job at {company} matches “{words}”.",
    both: "No job at {company} matches “{words}” with these filters.",
    filters: "No job at {company} matches these filters.",
    all: {
      one: "Show the {count} job",
      other: "Show all {count} jobs",
    },
  },
} as const;
