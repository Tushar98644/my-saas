import { emptyResume, type Resume } from "./schema";

const NOW = Date.UTC(2026, 10, 8);

const b = (id: string, text: string) => ({ id, text });

export function jordanV2Resume(): Resume {
  return {
    ...emptyResume(NOW),
    id: "resume-jordan-v2",
    title: "Jordan Ellis",
    basics: {
      name: "Jordan Ellis",
      headline: "Full-stack engineer",
      email: "hello@jordanellis.dev",
      phone: "",
      location: "Lisbon, Portugal",
      links: [
        { id: "l1", label: "GitHub", url: "https://github.com/jordanellis" },
        { id: "l2", label: "LinkedIn", url: "https://linkedin.com/in/jordan-ellis" },
        { id: "l3", label: "X", url: "https://x.com/jordanbuilds" },
        { id: "l4", label: "Website", url: "https://jordanellis.dev" },
      ],
    },
    summary:
      "I build fast, calm software for teams that move money and data, from the Postgres schema to the last pixel. Seven years shipping product end to end. Today I'm a senior engineer at Ledgerly, where 1.4 million payouts a month run on a pipeline I rebuilt.\n\nOpen to senior full-stack roles from January 2027.",
    experience: [
      {
        id: "e1",
        company: "Ledgerly",
        title: "Senior Software Engineer",
        location: "Lisbon · Remote",
        startDate: "Mar 2023",
        endDate: "Present",
        bullets: [
          b(
            "e1b1",
            "Rebuilt the payouts pipeline on Postgres and SQS; failed payouts fell 72% at 1.4M payouts a month.",
          ),
          b(
            "e1b2",
            "Cut dashboard p95 load from 3.1s to 0.9s with streamed rendering and batched queries.",
          ),
          b("e1b3", "Mentor four engineers and run the team's RFC process."),
        ],
      },
      {
        id: "e2",
        company: "Tripwise",
        title: "Software Engineer",
        location: "Berlin",
        startDate: "Jun 2020",
        endDate: "Feb 2023",
        bullets: [
          b(
            "e2b1",
            "Shipped an offline-first itinerary editor used by 300K people a month (React, IndexedDB, CRDT sync).",
          ),
          b("e2b2", "Merged six services behind one GraphQL gateway shared by web and mobile."),
          b("e2b3", "Raised booking conversion 11% with an A/B-tested checkout."),
        ],
      },
      {
        id: "e3",
        company: "Northwind Studio",
        title: "Frontend Developer",
        location: "Manchester, UK",
        startDate: "Aug 2018",
        endDate: "May 2020",
        bullets: [
          b(
            "e3b1",
            "Built 20+ client sites on a shared component library; every one scored 95+ on Lighthouse.",
          ),
          b(
            "e3b2",
            "Introduced visual regression tests that caught 40+ layout bugs before launch.",
          ),
        ],
      },
      {
        id: "e4",
        company: "Brightline",
        title: "Software Engineering Intern",
        location: "Leeds, UK",
        startDate: "Jun 2017",
        endDate: "Sep 2017",
        bullets: [
          b(
            "e4b1",
            "Built the usage-alerts service that warned 18,000 households about spikes in their energy use.",
          ),
          b(
            "e4b2",
            "Moved the nightly meter import from cron scripts to a queue; it went from 3 hours to 25 minutes.",
          ),
        ],
      },
      {
        id: "e5",
        company: "Paperplane Coffee",
        title: "Web Developer (part-time)",
        location: "Manchester, UK",
        startDate: "Sep 2016",
        endDate: "May 2018",
        bullets: [
          b(
            "e5b1",
            "Built and ran the roastery's online shop while at university; coffee subscriptions grew from 0 to 900.",
          ),
          b("e5b2", "Printed shipping labels straight from new orders, saving six hours a week."),
        ],
      },
    ],
    projects: [
      {
        id: "tally",
        name: "Tally",
        link: "https://github.com/jordanellis/tally",
        bullets: [
          b(
            "p1b1",
            "Privacy-first product analytics you can self-host in one command. 600+ sites, 38 contributors.",
          ),
        ],
      },
      {
        id: "shiftboard",
        name: "Shiftboard",
        link: "https://shiftboard.app",
        bullets: [
          b(
            "p2b1",
            "Rota planning for small restaurants, with swaps staff can do from their phone. 140 paying venues, $3.1K MRR.",
          ),
        ],
      },
      {
        id: "pgsnap",
        name: "pgsnap",
        link: "https://github.com/jordanellis/pgsnap",
        bullets: [
          b(
            "p3b1",
            "Snapshot and branch Postgres databases for tests in seconds. Used in CI at 300+ teams.",
          ),
        ],
      },
      {
        id: "platform9",
        name: "Platform 9",
        link: "https://github.com/jordanellis/platform9",
        bullets: [
          b("p4b1", "Live Lisbon metro departures that still work underground. 12K monthly users."),
        ],
      },
      {
        id: "tab",
        name: "Tab",
        link: "https://github.com/jordanellis/tab",
        bullets: [
          b(
            "p5b1",
            "Snap a restaurant receipt, tap who had what, and everyone gets a payment link. Won Best Fintech Hack at Lisbon Hack Week.",
          ),
        ],
      },
      {
        id: "quayside",
        name: "Quayside",
        link: "https://github.com/jordanellis/quayside",
        bullets: [
          b(
            "p6b1",
            "Open-source status pages and uptime checks for small teams. 900+ status pages hosted.",
          ),
        ],
      },
      {
        id: "inkwell",
        name: "Inkwell",
        link: "https://github.com/jordanellis/inkwell",
        bullets: [
          b(
            "p7b1",
            "A markdown-first blog engine that builds 400 posts to plain HTML in 0.6 seconds.",
          ),
        ],
      },
    ],
    education: [
      {
        id: "ed1",
        school: "University of Manchester",
        degree: "BSc",
        field: "Computer Science, First-class honours",
        location: "Manchester",
        startDate: "2015",
        endDate: "2018",
        bullets: [
          b("ed1b1", "Dissertation: offline editing that syncs without conflicts, built on CRDTs."),
          b("ed1b2", "Ran the computing society's weekly build night for two years."),
        ],
      },
    ],
    skills: [
      { id: "s1", label: "Languages", items: ["TypeScript", "SQL", "Go", "Python"] },
      {
        id: "s2",
        label: "Frontend",
        items: ["React", "Next.js", "CSS / Tailwind", "React Native"],
      },
      { id: "s3", label: "Backend", items: ["Node.js", "PostgreSQL", "GraphQL", "Redis", "Kafka"] },
      { id: "s4", label: "Infra", items: ["AWS", "Docker", "Terraform", "GitHub Actions"] },
      {
        id: "s5",
        label: "Practices",
        items: ["Testing", "Accessibility", "Observability", "Technical writing"],
      },
    ],
  };
}
