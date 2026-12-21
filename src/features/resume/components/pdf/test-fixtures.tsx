import { emptyResume, type Resume } from "@/features/resume/lib/schema";

export function sampleResume(): Resume {
  const resume = emptyResume(0);
  return {
    ...resume,
    title: "Backend roles",
    basics: {
      name: "Maya Lindqvist",
      headline: "Senior Backend Engineer",
      email: "maya.lindqvist@example.com",
      phone: "+1 415 555 0142",
      location: "Toronto, Canada",
      links: [
        { id: "l1", label: "LinkedIn", url: "https://www.linkedin.com/in/mayalindqvist/" },
        { id: "l2", label: "GitHub", url: "github.com/mayal" },
      ],
    },
    summary:
      "Backend engineer with 7 years of experience building payment and data platforms. Known for turning slow, fragile services into fast and reliable ones.",
    experience: [
      {
        id: "e1",
        title: "Senior Backend Engineer",
        company: "Northwind Payments",
        location: "Toronto, Canada",
        startDate: "Jan 2021",
        endDate: "Present",
        bullets: [
          {
            id: "b1",
            text: "Cut checkout latency 38% by moving fraud checks off the request path into a Kafka-backed worker pool.",
          },
          {
            id: "b2",
            text: "Led the migration of 40 services from a shared PostgreSQL cluster to per-team databases with zero downtime.",
          },
          {
            id: "b3",
            text: "Built an internal Kubernetes deployment tool now used by 12 teams, cutting release time from 2 hours to 15 minutes.",
          },
        ],
      },
      {
        id: "e2",
        title: "Software Engineer",
        company: "Bluefin Analytics",
        location: "Berlin, Germany",
        startDate: "Jun 2017",
        endDate: "Dec 2020",
        bullets: [
          {
            id: "b4",
            text: "Designed a TypeScript and Node.js ingestion API that handles 2 billion events a month.",
          },
          {
            id: "b5",
            text: "Reduced cloud costs by $180,000 a year by rightsizing AWS instances and adding autoscaling.",
          },
          {
            id: "b6",
            text: "Mentored 4 junior engineers through code reviews and weekly pairing sessions.",
          },
          { id: "b7", text: "   " },
        ],
      },
    ],
    education: [
      {
        id: "s1",
        school: "University of Edinburgh",
        degree: "BSc",
        field: "Computer Science",
        location: "Edinburgh, UK",
        startDate: "2013",
        endDate: "2017",
        bullets: [],
      },
    ],
    projects: [
      {
        id: "p1",
        name: "Ledger Lint",
        link: "github.com/mayal/ledger-lint",
        bullets: [
          {
            id: "b8",
            text: "Open-source tool that flags rounding errors in financial reports, with 1,200 stars on GitHub.",
          },
        ],
      },
    ],
    skills: [
      { id: "k1", label: "Languages", items: ["TypeScript", "Go", "SQL", "Python"] },
      {
        id: "k2",
        label: "Infrastructure",
        items: ["Kubernetes", "AWS", "Terraform", "Kafka", "PostgreSQL"],
      },
    ],
    certifications: [
      {
        id: "c1",
        name: "AWS Certified Solutions Architect",
        issuer: "Amazon Web Services",
        date: "2022",
      },
    ],
  };
}

export function richResume(): Resume {
  const resume = sampleResume();
  const [first, second] = resume.experience;
  resume.experience = [
    {
      ...first!,
      bullets: [
        ...first!.bullets,
        { id: "b-hidden", text: "Hidden line about Kafka.", hidden: true },
      ],
    },
    {
      id: "e1b",
      title: "Backend Engineer",
      company: "northwind payments",
      location: "Toronto, Canada",
      startDate: "Mar 2019",
      endDate: "Dec 2020",
      bullets: [{ id: "b1b", text: "Owned the ledger service through its first audit." }],
    },
    second!,
    {
      id: "e-hidden",
      title: "Hidden Intern",
      company: "Secret Labs",
      location: "",
      startDate: "2015",
      endDate: "2016",
      bullets: [{ id: "b-int", text: "A job the person chose to hide." }],
      hidden: true,
    },
  ];
  resume.skills = [
    ...resume.skills,
    { id: "k-hidden", label: "Hobbies", items: ["Chess"], hidden: true },
  ];
  resume.certifications = [
    ...resume.certifications,
    { id: "c-hidden", name: "Hidden Certificate", issuer: "Nowhere", date: "2010", hidden: true },
  ];
  resume.sectionTitles = { experience: "Work history", skills: "Toolbox" };
  resume.hiddenSections = ["projects"];
  resume.extras = [
    {
      id: "x-lang",
      kind: "languages",
      title: "Languages",
      items: [
        { id: "l1", title: "Spanish", subtitle: "Fluent", date: "", detail: "", bullets: [] },
        { id: "l2", title: "French", subtitle: "Basic", date: "", detail: "", bullets: [] },
        {
          id: "l3",
          title: "Klingon",
          subtitle: "",
          date: "",
          detail: "",
          bullets: [],
          hidden: true,
        },
      ],
    },
    {
      id: "x-hidden",
      kind: "custom",
      title: "Hidden Section",
      items: [{ id: "h1", title: "Nothing here", subtitle: "", date: "", detail: "", bullets: [] }],
      hidden: true,
    },
    {
      id: "x-awards",
      kind: "awards",
      title: "Awards",
      items: [
        {
          id: "a1",
          title: "Best Paper Award",
          subtitle: "ACM SIGMOD",
          date: "2021",
          detail: "For work on streaming ledgers.",
          bullets: [{ id: "ab1", text: "Chosen from 400 submissions." }],
        },
      ],
    },
  ];
  resume.design = { accent: "navy", font: "serif", density: "compact" };
  return resume;
}
