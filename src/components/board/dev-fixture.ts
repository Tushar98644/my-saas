import type {
  BoardJob,
  BoardMore,
  BoardQuery,
  BoardResponse,
  CompaniesResponse,
  CompanyDetail,
  CompanyFounders,
  CompanySummary,
  SalariesResponse,
  SuggestField,
  SuggestItem,
  SuggestResponse,
} from "./types";

// Development only: lets the board render before /api/board answers locally. Never used in production.
const H = 3_600_000;
const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const at = (hours: number) => new Date(Date.now() - hours * H).toISOString();
const pay = (min: number, max: number, currency = "USD") => ({
  min,
  max,
  currency,
  period: "year",
});

const ROWS: [
  string,
  string,
  string,
  string,
  BoardJob["workplace"],
  BoardJob["level"],
  BoardJob["pay"],
  number,
  string[],
][] = [
  [
    "Product Designer",
    "Substack",
    "San Francisco, US",
    "US",
    "remote",
    "mid",
    pay(135000, 175000),
    3,
    ["Figma", "Prototyping", "iOS", "Design systems", "React"],
  ],
  [
    "Product Designer",
    "OAK'S LAB",
    "Prague, Czechia",
    "CZ",
    "remote",
    "mid",
    pay(60000, 80000, "EUR"),
    5,
    ["Figma", "User research", "UX", "UI"],
  ],
  [
    "Staff Product Designer",
    "Apollo GraphQL",
    "Remote, US or Canada",
    "US",
    "remote",
    "lead",
    pay(190000, 230000),
    30,
    ["Figma", "Design systems", "Developer tools"],
  ],
  [
    "Product Designer, Revenue",
    "Stripe",
    "New York, US",
    "US",
    "hybrid",
    "mid",
    pay(156000, 234000),
    52,
    ["Figma", "Prototyping", "Payments"],
  ],
  [
    "Senior Frontend Engineer",
    "Nightfall AI",
    "Bengaluru, India",
    "IN",
    "remote",
    "senior",
    null,
    7,
    ["React", "TypeScript", "GraphQL"],
  ],
  [
    "Full-Stack Engineer, Frontend",
    "ElevenLabs",
    "London, UK",
    "GB",
    "remote",
    "senior",
    null,
    20,
    ["React", "TypeScript", "Python"],
  ],
  [
    "Product Designer, Middle East",
    "Gecko Robotics",
    "Abu Dhabi, UAE",
    "AE",
    "onsite",
    "mid",
    null,
    44,
    ["Figma", "UX", "Industrial"],
  ],
  [
    "Associate Product Designer",
    "Rho",
    "New York, US",
    "US",
    "onsite",
    "junior",
    pay(90000, 110000),
    70,
    ["Figma", "UI", "Accessibility"],
  ],
  [
    "Data Engineer",
    "Grab",
    "Singapore",
    "SG",
    "hybrid",
    "mid",
    pay(96000, 132000, "SGD"),
    11,
    ["Python", "Spark", "SQL", "Airflow"],
  ],
  [
    "Backend Engineer, Payments",
    "Mercado Libre",
    "São Paulo, Brazil",
    "BR",
    "hybrid",
    "senior",
    null,
    15,
    ["Java", "Kotlin", "AWS"],
  ],
  [
    "UX Researcher",
    "Canva",
    "Sydney, Australia",
    "AU",
    "hybrid",
    "senior",
    pay(150000, 180000, "AUD"),
    26,
    ["User research", "UX", "Interviews"],
  ],
  [
    "Senior Product Designer",
    "Pennylane",
    "Paris, France",
    "FR",
    "remote",
    "senior",
    pay(70000, 90000, "EUR"),
    9,
    ["Figma", "Design systems", "Product design", "Fintech"],
  ],
  [
    "Mobile Engineer, iOS",
    "Revolut",
    "Berlin, Germany",
    "DE",
    "hybrid",
    "mid",
    null,
    33,
    ["Swift", "iOS", "SwiftUI"],
  ],
  [
    "Product Manager, Growth",
    "Notion",
    "Tokyo, Japan",
    "JP",
    "onsite",
    "senior",
    null,
    60,
    ["Product", "Growth", "SQL"],
  ],
  [
    "Machine Learning Engineer",
    "Sarvam AI",
    "Bengaluru, India",
    "IN",
    "onsite",
    "mid",
    null,
    2,
    ["Python", "PyTorch", "LLMs"],
  ],
  [
    "Product Designer, Growth",
    "Spotify",
    "Stockholm, Sweden",
    "SE",
    "remote",
    "mid",
    pay(52000, 68000, "EUR"),
    6,
    ["Figma", "Prototyping", "A/B testing", "UX"],
  ],
  [
    "Senior Product Designer",
    "Figma",
    "London, UK",
    "GB",
    "remote",
    "senior",
    pay(95000, 125000, "GBP"),
    30,
    ["Figma", "Design systems", "Prototyping", "UI"],
  ],
  [
    "Product Designer, Payments",
    "Shopify",
    "Berlin, Germany",
    "DE",
    "remote",
    "mid",
    pay(70000, 88000, "EUR"),
    40,
    ["Figma", "UX", "Payments", "Accessibility"],
  ],
  [
    "Lead Product Designer",
    "Airbnb",
    "Dublin, Ireland",
    "IE",
    "remote",
    "lead",
    pay(110000, 140000, "EUR"),
    75,
    ["Design systems", "User research", "Leadership"],
  ],
  [
    "Product Designer, Editor",
    "Notion",
    "Amsterdam, Netherlands",
    "NL",
    "remote",
    "mid",
    null,
    96,
    ["Figma", "Prototyping", "React", "UI"],
  ],
  [
    "Junior Product Designer",
    "Vercel",
    "Lisbon, Portugal",
    "PT",
    "remote",
    "junior",
    pay(38000, 48000, "EUR"),
    58,
    ["Figma", "UI", "Web"],
  ],
  [
    "Design Engineer",
    "Linear",
    "Remote, Europe",
    "DE",
    "remote",
    "senior",
    pay(140000, 190000),
    18,
    ["React", "Figma", "Prototyping", "UI"],
  ],
];

const JOBS: BoardJob[] = ROWS.map(
  ([title, company, place, country, workplace, level, p, hours, skills], i) => ({
    id: String(1000 + i),
    title,
    company,
    companySlug: slug(company),
    logo: null,
    place,
    country,
    workplace,
    level,
    type: "full_time",
    pay: p,
    postedAt: at(hours),
    skills,
    isNew: hours < 24,
    visa: i % 4 === 0,
  }),
);

// A city's sample page: the city's own sample jobs, then the other sample roles placed there.
function cityPool(pool: BoardJob[], where: string): BoardJob[] {
  const home = JOBS.find((j) => j.place.toLowerCase().includes(where));
  if (!home) return pool;
  return pool.map((j, i) =>
    j.place.toLowerCase().includes(where)
      ? j
      : {
          ...j,
          id: `${j.id}-at-${i}`,
          place: home.place,
          country: home.country,
          workplace: j.workplace === "remote" ? "hybrid" : j.workplace,
        },
  );
}

// Sample job types and startups, so the sidebar's Job type, Company and Country groups work in the preview.
const SAMPLE_TYPE = (id: string) =>
  (
    [
      "full_time",
      "full_time",
      "full_time",
      "contract",
      "full_time",
      "part_time",
      "full_time",
      "internship",
    ] as const
  )[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 8]!;
const STARTUPS = new Set([
  "linear",
  "elevenlabs",
  "pennylane",
  "rho",
  "nightfall-ai",
  "sarvam-ai",
  "oak-s-lab",
  "gecko-robotics",
  "trm-labs",
  "apollo-graphql",
  "substack",
]);

// Sample kinds of role, read from the sample titles.
type SampleRole = NonNullable<BoardQuery["role"]>[number];
const SAMPLE_ROLES: [RegExp, SampleRole][] = [
  [/design/i, "design"],
  [/product manager/i, "product"],
  [/data|machine learning|\bml\b|\bai\b/i, "data"],
  [/engineer|developer/i, "engineering"],
  [/market|content|growth/i, "marketing"],
  [/sales|account/i, "sales"],
  [/support|success/i, "support"],
  [/recruit|people|talent/i, "people"],
  [/financ|accountant/i, "finance"],
  [/legal|counsel/i, "legal"],
];
const sampleRole = (title: string): SampleRole =>
  SAMPLE_ROLES.find(([test]) => test.test(title))?.[1] ?? "operations";

export function devBoard(query: BoardQuery): BoardResponse {
  const q = query.q.toLowerCase().split(/\s+/).filter(Boolean);
  const where = query.where.toLowerCase();
  const hours = { any: Infinity, "24h": 24, "7d": 168, "30d": 720 }[query.posted];
  const base = query.company ? companyPool(query.company) : JOBS;
  let jobs = (query.companies && where ? cityPool(base, where) : base).filter((j) => {
    const text = `${j.title} ${j.company} ${j.skills.join(" ")}`.toLowerCase();
    if (q.length && !q.every((w) => text.includes(w.replace(/s$/, "")))) return false;
    if (
      where &&
      !(where === "europe"
        ? ["CZ", "FR", "DE", "GB", "SE", "IE", "NL", "PT"].includes(j.country ?? "")
        : j.place.toLowerCase().includes(where))
    )
      return false;
    if ((Date.now() - Date.parse(j.postedAt)) / H > hours) return false;
    if (query.workplace.length && !query.workplace.includes(j.workplace!)) return false;
    if (query.pay && !j.pay) return false;
    if (query.type?.length && !query.type.includes(SAMPLE_TYPE(j.id))) return false;
    if (query.role?.length && !query.role.includes(sampleRole(j.title))) return false;
    if (query.startup && !STARTUPS.has(j.companySlug ?? "")) return false;
    if (query.country?.length && !query.country.includes(j.country ?? "")) return false;
    if (query.company && j.companySlug !== query.company) return false;
    return true;
  });
  if (query.sort === "pay") jobs = [...jobs].sort((a, b) => (b.pay?.max ?? 0) - (a.pay?.max ?? 0));
  const n = jobs.length;
  // A narrow search (a few sample jobs) keeps its true count, so the few-results line and nearby roles show.
  const narrow = q.length > 0 && n < 3;
  const scale = (x: number) => (query.company || narrow ? x : Math.round(x * 6143));
  return {
    total: scale(n),
    page: 1,
    pages: Math.max(1, Math.ceil(scale(n) / 20)),
    updatedAt: new Date().toISOString(),
    newToday: 4118,
    countries: 94,
    companies: 10324,
    ...(n === 0 && query.q.trim().toLowerCase() === "enginer" ? { didYouMean: "engineer" } : {}),
    ...(n === 0 ? { relax: sampleRelax(query) } : {}),
    facets: {
      role: jobs.reduce<NonNullable<BoardResponse["facets"]["role"]>>((all, j) => {
        const role = sampleRole(j.title);
        return { ...all, [role]: (all[role] ?? 0) + scale(1) };
      }, {}),
      type: Object.fromEntries(
        ["full_time", "part_time", "contract", "internship"].map((t) => [
          t,
          scale(jobs.filter((j) => SAMPLE_TYPE(j.id) === t).length),
        ]),
      ),
      startup: scale(jobs.filter((j) => STARTUPS.has(j.companySlug ?? "")).length),
      country: [
        ...jobs.reduce(
          (m, j) => (j.country ? m.set(j.country, (m.get(j.country) ?? 0) + 1) : m),
          new Map<string, number>(),
        ),
      ]
        .map(([code, k]) => ({ code, n: scale(k) }))
        .sort((a, b) => b.n - a.n),
      posted: {
        any: scale(n),
        "24h": scale(jobs.filter((j) => j.isNew).length),
        "7d": scale(n * 0.7),
        "30d": scale(n * 0.95),
      },
      level: { junior: scale(1), mid: scale(6), senior: scale(6), lead: scale(1) },
      workplace: { remote: scale(7), hybrid: scale(5), onsite: scale(4) },
      region: {
        north_america: scale(5),
        europe: scale(5),
        south_asia: scale(2),
        east_asia: scale(1),
        southeast_asia_oceania: scale(2),
        latam: scale(1),
        middle_east: scale(1),
      },
      pay: scale(jobs.filter((j) => j.pay).length),
      visa: scale(4),
    },
    topCompanies: query.companies
      ? summaries()
          .map((c, i) => ({
            name: c.name,
            slug: c.slug,
            logo: null,
            count: Math.max(3, Math.round((c.jobs * 4.2) / (1 + i * 0.15))),
          }))
          .sort((x, y) => y.count - x.count)
      : [
          { name: "Stripe", slug: slug("Stripe"), logo: null, count: 48 },
          { name: "ElevenLabs", slug: slug("ElevenLabs"), logo: null, count: 31 },
          { name: "Substack", slug: slug("Substack"), logo: null, count: 22 },
          { name: "Linear", slug: slug("Linear"), logo: null, count: 19 },
          { name: "Pennylane", slug: slug("Pennylane"), logo: null, count: 17 },
        ],
    payByLevel: {
      junior: { median: 78000, currency: "USD", n: 140 },
      mid: { median: 112000, currency: "USD", n: 402 },
      senior: { median: 151000, currency: "USD", n: 288 },
      lead: { median: 188000, currency: "USD", n: 73 },
    },
    postedByDay: Array.from({ length: 30 }, (_, i) =>
      Math.round(scale(n) * (0.018 + 0.012 * Math.sin(i * 1.7) ** 2 + (i % 7 < 5 ? 0.01 : 0))),
    ),
    cities: [
      ["New York", "US", 40.71, -74.01, 9930],
      ["San Francisco", "US", 37.77, -122.42, 8412],
      ["London", "GB", 51.51, -0.13, 6288],
      ["Bengaluru", "IN", 12.97, 77.59, 5876],
      ["Berlin", "DE", 52.52, 13.4, 2914],
      ["Paris", "FR", 48.86, 2.35, 2620],
      ["Tokyo", "JP", 35.68, 139.69, 2201],
      ["Toronto", "CA", 43.65, -79.38, 2105],
      ["Singapore", "SG", 1.35, 103.82, 1736],
      ["Sydney", "AU", -33.87, 151.21, 1190],
      ["Prague", "CZ", 50.08, 14.44, 1102],
      ["São Paulo", "BR", -23.55, -46.63, 1048],
      ["Amsterdam", "NL", 52.37, 4.9, 990],
      ["Dublin", "IE", 53.35, -6.26, 902],
      ["Austin", "US", 30.27, -97.74, 880],
      ["Seattle", "US", 47.61, -122.33, 1640],
      ["Chicago", "US", 41.88, -87.63, 1320],
      ["Stockholm", "SE", 59.33, 18.07, 610],
      ["Lisbon", "PT", 38.72, -9.14, 540],
      ["Abu Dhabi", "AE", 24.45, 54.38, 640],
      ["Mexico City", "MX", 19.43, -99.13, 720],
      ["Seoul", "KR", 37.57, 126.98, 980],
      ["Hyderabad", "IN", 17.39, 78.49, 2210],
      ["Shanghai", "CN", 31.23, 121.47, 760],
      ["Lagos", "NG", 6.52, 3.38, 210],
      ["Nairobi", "KE", -1.29, 36.82, 180],
      ["Cape Town", "ZA", -33.92, 18.42, 260],
      ["Madrid", "ES", 40.42, -3.7, 830],
      ["Warsaw", "PL", 52.23, 21.01, 700],
      ["Bogotá", "CO", 4.71, -74.07, 300],
    ].map(([name, country, lat, lon, count]) => ({
      name: name as string,
      country: country as string,
      lat: lat as number,
      lon: lon as number,
      count: count as number,
    })),
    jobs: jobs.map(withFacts),
    // A narrow search shows nearby roles, as the real board does for a role query.
    ...(n > 0 && n < 10 && q.length
      ? {
          related: {
            role: "Software developer",
            jobs: JOBS.filter((j) => !jobs.includes(j)).slice(0, 4),
          },
        }
      : {}),
  };
}

// Sample history and pay comparisons on a few sample jobs, to show the panel's notes.
function withFacts(job: BoardJob, i: number): BoardJob {
  const since = new Date(Date.now() - (40 + i) * 86_400_000).toISOString();
  return {
    ...job,
    ...(i % 4 === 0
      ? { history: { posts: 3, since } }
      : i % 4 === 1
        ? { history: { posts: 1, since } }
        : {}),
    ...(job.pay && !job.pay.ote
      ? { usual: { pct: ((i * 7) % 30) - 8, role: job.title.toLowerCase(), n: 48 } }
      : {}),
  };
}

// A company's sample list holds as many jobs as its header says: its own sample jobs, then other sample roles under its name.
function companyPool(key: string): BoardJob[] {
  const own = JOBS.filter((j) => j.companySlug === key);
  const c = summaries().find((x) => x.slug === key);
  if (!c || !own.length) return own;
  const rest = JOBS.filter((j) => j.companySlug !== key);
  const extra = Array.from({ length: Math.max(0, c.jobs - own.length) }, (_, i) => {
    const j = rest[i % rest.length]!;
    return {
      ...j,
      id: `${j.id}-${key}-${i}`,
      company: c.name,
      companySlug: key,
      logo: own[0]!.logo,
    };
  });
  return [...own, ...extra];
}

// Companies built from the sample jobs, with counts scaled like the board's.
function summaries(): CompanySummary[] {
  const by = new Map<string, BoardJob[]>();
  for (const j of JOBS) by.set(j.companySlug!, [...(by.get(j.companySlug!) ?? []), j]);
  const extra: Record<string, number> = {
    stripe: 48,
    elevenlabs: 31,
    substack: 22,
    linear: 19,
    pennylane: 17,
    notion: 64,
    spotify: 41,
    figma: 27,
    shopify: 88,
    airbnb: 53,
    canva: 36,
    grab: 72,
    revolut: 95,
  };
  return [...by.entries()].map(([key, jobs]) => {
    const n = extra[key] ?? 4 + ((key.length * 7) % 23);
    return {
      slug: key,
      name: jobs[0]!.company,
      jobs: n,
      newThisWeek: Math.round(n * 0.18),
      countries: 1 + (key.length % 9),
      topPlaces: [...new Set(jobs.map((j) => j.place))].slice(0, 3),
      levels: Object.fromEntries(jobs.map((j) => [j.level!, n])),
      remoteShare: jobs.filter((j) => j.workplace === "remote").length / jobs.length,
      latestPostedAt: jobs
        .map((j) => j.postedAt)
        .sort()
        .at(-1)!,
    };
  });
}

export function devCompanies(q: string, sort: "jobs" | "name" = "jobs"): CompaniesResponse {
  const word = q.trim().toLowerCase();
  const list = summaries()
    .filter((c) => !word || c.name.toLowerCase().includes(word))
    .sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : b.jobs - a.jobs));
  return { total: list.length, page: 1, pages: 1, companies: list };
}

export const devFounders = (): CompanyFounders => ({
  locked: false,
  people: [
    { name: "Sample Person", role: "Co-founder and CEO", profile: "https://example.com" },
    { name: "Second Sample", role: "Co-founder" },
  ],
});

export function devCompany(key: string): CompanyDetail | null {
  const all = summaries();
  const c = all.find((x) => x.slug === key);
  if (!c) return null;
  const jobs = companyPool(key);
  const count = (f: (j: BoardJob) => string | null | undefined) => {
    const m = new Map<string, number>();
    for (const j of jobs) {
      const k = f(j);
      if (k) m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  };
  const country = new Map(jobs.map((j) => [j.place.split(",")[0]!, j.country ?? ""]));
  return {
    slug: c.slug,
    name: c.name,
    jobs: jobs.length,
    newThisWeek: c.newThisWeek,
    countries: new Set(jobs.map((j) => j.country)).size,
    places: [...count((j) => j.place.split(",")[0])]
      .sort((x, y) => y[1] - x[1])
      .slice(0, 6)
      .map(([name, n]) => ({ name, country: country.get(name)!, count: n })),
    levels: Object.fromEntries(count((j) => j.level)),
    workplaces: Object.fromEntries(count((j) => j.workplace)),
    postedByDay: Array.from({ length: 30 }, (_, i) =>
      Math.max(0, Math.round((c.jobs / 12) * (1 + Math.sin(i / 2.3)))),
    ),
    new30: jobs.length,
    remoteShare: jobs.length
      ? jobs.filter((j) => j.workplace === "remote").length / jobs.length
      : 0,
    placesAre: "cities",
    pay: null,
    about: {
      summary: "Sample company for the fixture",
      website: "https://example.com",
      founded: 2015,
      hq: "Berlin, Germany",
      industry: "Software",
    },
    founders: { locked: true, count: 2 },
    similar: all
      .filter((x) => x.slug !== key)
      .sort((a, b) => b.jobs - a.jobs)
      .slice(0, 6)
      .map(({ slug: s2, name, jobs: n }) => ({ slug: s2, name, jobs: n })),
  };
}

// Sample pay for the Salaries page preview: shaped like /api/board/salaries, numbers made up.
const LOCAL: Record<string, [string, number]> = {
  GB: ["GBP", 0.79],
  DE: ["EUR", 0.92],
  CA: ["CAD", 1.36],
  NL: ["EUR", 0.92],
  AU: ["AUD", 1.52],
  SG: ["SGD", 1.34],
  IE: ["EUR", 0.92],
};

export function devSalaries(q: string): SalariesResponse {
  const k = 1 + (q.trim().length % 5) * 0.06;
  const r = (n: number) => Math.round((n * k) / 1000) * 1000;
  const hist = [3, 9, 18, 31, 42, 37, 26, 15, 8, 4];
  return {
    n: 903,
    currency: "USD",
    median: r(118000),
    p25: r(86000),
    p75: r(152000),
    byLevel: {
      junior: { n: 120, median: r(78000), p25: r(64000), p75: r(90000) },
      mid: { n: 380, median: r(112000), p25: r(92000), p75: r(130000) },
      senior: { n: 310, median: r(151000), p25: r(128000), p75: r(175000) },
      lead: { n: 93, median: r(188000), p25: r(160000), p75: r(215000) },
    },
    byCountry: [
      ["US", 412, 142000],
      ["GB", 121, 96000],
      ["DE", 88, 84000],
      ["CA", 64, 108000],
      ["NL", 41, 82000],
      ["AU", 38, 112000],
      ["SG", 29, 98000],
      ["IE", 22, 91000],
    ].map(([country, n, m]) => {
      const [currency, rate] = LOCAL[country as string] ?? ["USD", 1];
      return {
        country: country as string,
        n: n as number,
        median: r(m as number),
        currency,
        localMedian: Math.round((r(m as number) * rate) / 1000) * 1000,
      };
    }),
    ratesAsOf: "2026-12-01",
    excluded: 41,
    roles: [
      ["Software engineer", 214, 138000],
      ["Product designer", 96, 121000],
      ["Data analyst", 74, 92000],
      ["Product manager", 71, 146000],
      ["Data engineer", 52, 134000],
      ["Account executive", 47, 98000],
      ["Nurse", 33, 81000],
    ].map(([title, n, m]) => ({ title: title as string, n: n as number, median: r(m as number) })),
    histogram: hist.map((count, i) => ({
      from: r(40000 + i * 20000),
      to: r(60000 + i * 20000),
      count,
    })),
  };
}

function sampleRelax(query: BoardQuery): NonNullable<BoardResponse["relax"]> {
  const without: [NonNullable<BoardResponse["relax"]>[number]["filter"], Partial<BoardQuery>][] =
    [];
  if (query.where) without.push(["where", { where: "" }]);
  if (query.posted !== "any") without.push(["posted", { posted: "any" }]);
  if (query.workplace.length) without.push(["workplace", { workplace: [] }]);
  if (query.pay) without.push(["pay", { pay: false }]);
  if (query.startup) without.push(["startup", { startup: false }]);
  if (query.type?.length) without.push(["type", { type: [] }]);
  if (query.country?.length) without.push(["country", { country: [] }]);
  if (query.role?.length) without.push(["role", { role: [] }]);
  // Each step drops one filter, so this ends.
  return without
    .map(([filter, patch]) => ({ filter, count: devBoard({ ...query, ...patch }).total }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);
}

export function devSuggest(field: SuggestField, typed: string): SuggestResponse {
  const q = typed.trim().toLowerCase();
  const seen = new Map<string, SuggestItem>();
  const add = (kind: SuggestItem["kind"], label: string) => {
    if (!label || (q && !` ${label.toLowerCase()}`.includes(` ${q}`))) return;
    const item = seen.get(label);
    if (item) item.count++;
    else seen.set(label, { kind, label, value: label, count: 1 });
  };
  for (const job of JOBS) {
    if (field === "what") {
      add("role", job.title);
      add("company", job.company);
    } else add(job.place.includes(",") ? "city" : "country", job.place);
  }
  return { items: [...seen.values()].sort((a, b) => b.count - a.count).slice(0, 8) };
}

export function devMore(id: string): BoardMore {
  const job = JOBS.find((j) => j.id === id);
  if (!job) return { similar: [], company: [] };
  const others = JOBS.filter((j) => j.id !== id);
  return {
    similar: others
      .filter((j) => j.company !== job.company && sampleRole(j.title) === sampleRole(job.title))
      .slice(0, 4),
    company: others.filter((j) => j.company === job.company).slice(0, 4),
  };
}
