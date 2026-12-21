// The job list pages (/jobs, src/lean/pages/job-list.tsx). English only: each title is put together from a role and a
// place (src/features/jobs/lib/lists/lists.ts), which other languages would order their own way.
const jobLists = {
  crumb: "Jobs by role and place",
  // In the trail above a page's title, which has to fit a phone.
  crumbShort: "Jobs",
  listMeta: {
    title: "{title}: {about} open now",
    description:
      "{count} open {said}, checked every day. See the pay, company and place of each one before you apply.",
  },
  hubMeta: {
    title: "Jobs by role, country and city",
    description:
      "{count} open jobs, checked every day. Pick a role, a country, a city or remote work and see pay, company and place for each job.",
  },
  hubIntro: "{count} open jobs, checked every day. Pick a role or a place to see the newest ones.",
  intro: "{count} open jobs.",
  introWeek: "{count} open jobs, {week} posted in the last 7 days.",
  related: "Related lists",
  kinds: "Kinds of job",
  newest: "Newest jobs",
  seeAll: "See all {count} jobs",
  companies: "Hiring the most",
  pay: "Usual pay a year",
  glance: {
    title: "At a glance",
    open: "Open jobs",
    week: "Posted this week",
    remote: "Remote",
    visa: "Company sponsors visas",
  },
  remote: "Remote",
  hybrid: "Hybrid",
  short: {
    title: "In short",
    open: "On {date} there are {count} open {said} on Otto Sensei.",
    week: "{count} of them were posted in the last 7 days.",
    companies: "{names} have the most.",
    pay: "Where the post states pay, the usual offer at {level} level is about {pay} a year ({count} posts).",
    remote: "{count} can be done remotely.",
  },
  byCity: "{what} by city",
  byCountry: "{what} by country",
  others: "Other jobs",
  othersIn: "Other jobs in {place}",
  hub: {
    countries: "Jobs by country",
    cities: "Jobs by city",
    remote: "Remote jobs by country",
  },
};

export default jobLists;
