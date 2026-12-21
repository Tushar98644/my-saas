import { inArray } from "drizzle-orm";
import type { Db, Tx } from "@/db/client";
import { jobPacks, packedJobs } from "@/db/schema";
import { publicJobId } from "./store/codes";
import { boardJobs, boardOfId, lockBoards, writeBoards, type PackJob } from "./store/packs";
import { settleBoard, settleContext } from "./store/settle";

// These boards' jobs with the search words their parts hold (a decoded part has none), so a board written again
// without settling keeps them.
async function heldJobs(tx: Tx, boards: readonly number[]): Promise<Map<number, PackJob[]>> {
  const held = await boardJobs(tx, boards);
  if (boards.length === 0) return held;
  const words = new Map(
    (
      await tx
        .select({ id: packedJobs.id, search: packedJobs.search })
        .from(packedJobs)
        .where(inArray(packedJobs.board, [...boards]))
    ).map((row) => [row.id, row.search]),
  );
  for (const [board, jobs] of held)
    held.set(
      board,
      jobs.map((job) => ({ ...job, search: words.get(job.id) ?? "" })),
    );
  return held;
}

// Every stored job (packs.ts), by id: what a test read from listings before the packed store.
export async function storedJobs(db: Db): Promise<PackJob[]> {
  const boards = (await db.selectDistinct({ board: jobPacks.board }).from(jobPacks)).map(
    (row) => row.board,
  );
  return [...(await boardJobs(db, boards)).values()].flat().sort((a, b) => a.id - b.id);
}

// Each stored job's public id with its source's own id, for tests that pick one by that id.
export async function storedJobIds(db: Db): Promise<{ id: string; externalId: string }[]> {
  return (await storedJobs(db)).map((job) => ({ id: publicJobId(job.id), externalId: job.ext }));
}

// Stored jobs changed in place, as a test once updated listings: `change` runs on each job `match` picks, and their
// boards are written again. With settle, the boards are settled after (as a save would), else written as changed.
export async function changeJobs(
  db: Db,
  match: (job: PackJob) => boolean,
  change: (job: PackJob) => void,
  { settle = false, now = Date.now() }: { settle?: boolean; now?: number } = {},
): Promise<number> {
  const all = await storedJobs(db);
  const boards = [...new Set(all.filter(match).map((job) => boardOfId(job.id)))];
  let changed = 0;
  await db.transaction(async (tx) => {
    await lockBoards(tx, boards);
    const held = await heldJobs(tx, boards);
    const next = new Map<number, PackJob[]>();
    for (const [board, jobs] of held) {
      const copies = jobs.map((job) => ({ ...job }));
      for (const job of copies)
        if (match(job)) {
          change(job);
          changed += 1;
        }
      next.set(board, copies);
    }
    if (settle) {
      const ctx = await settleContext(tx, [...next.values()].flat());
      for (const jobs of next.values()) settleBoard(jobs, ctx, now);
    }
    await writeBoards(tx, next);
  });
  return changed;
}

// Stored jobs gone (all with no match), as a test once deleted from listings.
export async function dropJobs(
  db: Db,
  match: (job: PackJob) => boolean = () => true,
): Promise<number> {
  const all = await storedJobs(db);
  const boards = [...new Set(all.map((job) => boardOfId(job.id)))];
  let dropped = 0;
  await db.transaction(async (tx) => {
    await lockBoards(tx, boards);
    const next = new Map<number, PackJob[]>();
    for (const [board, jobs] of await heldJobs(tx, boards)) {
      const left = jobs.filter((job) => !match(job));
      dropped += jobs.length - left.length;
      if (left.length !== jobs.length) next.set(board, left);
    }
    await writeBoards(tx, next);
  });
  return dropped;
}

// More jobs stored beside a board's own (copies of a stored job, say), as a test once inserted listings in SQL.
export async function addJobs(db: Db, jobs: readonly PackJob[]): Promise<void> {
  const boards = [...new Set(jobs.map((job) => boardOfId(job.id)))];
  await db.transaction(async (tx) => {
    await lockBoards(tx, boards);
    const held = await heldJobs(tx, boards);
    const next = new Map<number, PackJob[]>();
    for (const board of boards) {
      const mine = jobs.filter((job) => boardOfId(job.id) === board);
      const ids = new Set(mine.map((job) => job.id));
      next.set(board, [...(held.get(board) ?? []).filter((job) => !ids.has(job.id)), ...mine]);
    }
    await writeBoards(tx, next);
  });
}

const ESCAPED =
  "&lt;div class=&quot;content-intro&quot;&gt;&lt;h2&gt;About Vercel:&lt;/h2&gt;&lt;p&gt;Vercel gives developers the tools to build and scale the web.&lt;/p&gt;&lt;/div&gt;" +
  "&lt;h3&gt;What you will do&lt;/h3&gt;&lt;ul&gt;&lt;li&gt;Build our dashboard in React, Next.js and TypeScript.&lt;/li&gt;" +
  "&lt;li&gt;Own services in Node.js and Go on AWS.&lt;/li&gt;&lt;/ul&gt;" +
  "&lt;p&gt;You have 5+ years of experience shipping web products.&lt;/p&gt;" +
  "&lt;p&gt;This role is remote, open to candidates in Germany.&lt;/p&gt;";

export const GREENHOUSE_BOARD = {
  jobs: [
    {
      absolute_url: "https://job-boards.greenhouse.io/vercel/jobs/6231864004",
      data_compliance: [{ type: "gdpr", requires_consent: false }],
      internal_job_id: 5231382004,
      location: { name: "Remote - Germany" },
      metadata: [{ id: 18783104004, name: "Career Site Categories", value: "Engineering" }],
      id: 6231864004,
      updated_at: "2026-10-30T14:45:41-04:00",
      requisition_id: "R-00010",
      title: "Senior Software Engineer, Dashboard",
      company_name: "Vercel",
      first_published: "2026-10-22T11:22:01-04:00",
      language: "en",
      application_deadline: null,
      content: ESCAPED,
      departments: [{ id: 4085775004, name: "Engineering" }],
      offices: [{ id: 4035415004, name: "Remote - Germany", location: "Berlin, Germany" }],
    },
    {
      absolute_url: "https://job-boards.greenhouse.io/vercel/jobs/6231864005",
      location: { name: "San Francisco, CA" },
      id: 6231864005,
      updated_at: "2026-11-01T10:00:00-04:00",
      title: "Account Executive, Commercial",
      company_name: "Vercel",
      first_published: "2026-10-25T09:00:00-04:00",
      application_deadline: "2026-12-31",
      content:
        "&lt;p&gt;Sell Vercel to growing companies. You know Salesforce and MEDDICC.&lt;/p&gt;",
    },
    { id: 1, title: "Broken", absolute_url: null, content: "" },
  ],
  meta: { total: 3 },
};

export const LEVER_POSTINGS = [
  {
    additionalPlain:
      "The United States base range for this position is $87,069-$124,385 plus equity.",
    additional:
      "<div>The United States base range for this position is $87,069-$124,385 plus equity.</div>",
    categories: {
      commitment: "Permanent",
      department: "Engineering",
      location: "Stockholm",
      team: "Platform",
      allLocations: ["Stockholm", "London"],
    },
    createdAt: 1792767640768,
    descriptionPlain: "Spotify is looking for a backend engineer.",
    description: "<div><p>Spotify is looking for a backend engineer to join Platform.</p></div>",
    id: "2A55D6C9-C564-443A-BE3E-A3851DB5A93B",
    lists: [
      {
        text: "What You'll Do",
        content: "<li>Build services in Java and Scala.</li><li>Run them on Kubernetes.</li>",
      },
      {
        text: "Who You Are",
        content: "<li>You have 3+ years of experience with distributed systems.</li>",
      },
    ],
    text: "Backend Engineer, Platform",
    country: "SE",
    workplaceType: "hybrid",
    hostedUrl: "https://jobs.lever.co/spotify/2a55d6c9-c564-443a-be3e-a3851db5a93b",
    applyUrl: "https://jobs.lever.co/spotify/2a55d6c9-c564-443a-be3e-a3851db5a93b/apply",
  },
  { id: "x", text: "No link", hostedUrl: "javascript:alert(1)" },
];

export const ASHBY_BOARD = {
  apiVersion: "1",
  jobs: [
    {
      id: "D3BC1CED-3CE4-4086-A050-555055DBB1FF",
      title: "Senior / Staff Fullstack Engineer",
      department: "Product",
      team: "Engineering",
      employmentType: "FullTime",
      location: "Europe",
      secondaryLocations: [{ location: "North America" }],
      publishedAt: "2026-10-27T20:13:45.158+00:00",
      isListed: true,
      isRemote: true,
      workplaceType: "Remote",
      jobUrl: "https://jobs.ashbyhq.com/linear/d3bc1ced-3ce4-4086-a050-555055dbb1ff",
      applyUrl: "https://jobs.ashbyhq.com/linear/d3bc1ced-3ce4-4086-a050-555055dbb1ff/application",
      descriptionHtml:
        "<p>At Linear, we're building the product development system for teams.</p><ul><li><p>Build features end to end in TypeScript, React and PostgreSQL.</p></li><li><p>Work with GraphQL and Node.js.</p></li></ul>",
      descriptionPlain: "At Linear, we're building the product development system for teams.",
    },
    {
      id: "0a000000-0000-4000-8000-000000000000",
      title: "Hidden role",
      isListed: false,
      jobUrl: "https://jobs.ashbyhq.com/linear/0a000000-0000-4000-8000-000000000000",
      descriptionHtml: "<p>Only by link.</p>",
    },
  ],
};

export const HIMALAYAS_PAGE = {
  comments: "Cursor pagination is now available.",
  updatedAt: 1794066876,
  offset: 0,
  limit: 20,
  totalCount: 116388,
  nextCursor: "MjAyNi0xMS0wN1QxNTo1NDoxNi40MDc0NTVafDI1MjQzNjI",
  jobs: [
    {
      title: "Product Designer",
      excerpt: "Design our mobile app.",
      companyName: "Acme Health",
      companySlug: "acme-health",
      employmentType: "Full Time",
      seniority: ["Mid-level"],
      locationRestrictions: ["United States", "Canada"],
      timezoneRestrictions: [-8, -5],
      categories: ["Product-Designer"],
      description:
        "<p>Design our mobile app in Figma.</p><p>Run user research with patients. Must be based in the United States or Canada.</p>",
      pubDate: 1794066876,
      expiryDate: 1799250875,
      applicationLink:
        "https://himalayas.app/companies/acme-health/jobs/product-designer?utm_source=api",
      guid: "https://himalayas.app/companies/acme-health/jobs/product-designer",
    },
  ],
};

export const REMOTE_OK_FEED = [
  {
    last_updated: 1794096003,
    legal:
      "API Terms of Service: Please link back (with follow, and without nofollow!) to the URL on Remote OK and mention Remote OK as a source.",
  },
  {
    slug: "remote-ai-developer-salvo-software-1137701",
    id: "1137701",
    epoch: 1794009602,
    date: "2026-11-07T00:00:02+00:00",
    company: "Salvo Software",
    company_logo: "",
    position: "AI Developer",
    tags: ["dev", "python", "docker"],
    description:
      "<p>Salvo Software builds custom software. You will ship LLM features in Python with PyTorch and Docker.</p>",
    location: "Worldwide",
    apply_url: "https://remoteOK.com/remote-jobs/remote-ai-developer-salvo-software-1137701",
    salary_min: 0,
    salary_max: 0,
    url: "https://remoteOK.com/remote-jobs/remote-ai-developer-salvo-software-1137701",
  },
];

export const WORKABLE_ACCOUNT = {
  name: "Blueground",
  description: "<p><strong>Blueground</strong> is a global proptech company.</p>",
  jobs: [
    {
      title: "Operations Lead - New York City",
      shortcode: "DF694D45CA",
      code: "",
      employment_type: "Full-time",
      telecommuting: false,
      department: "City Core",
      url: "https://apply.workable.com/j/DF694D45CA",
      shortlink: "https://apply.workable.com/j/DF694D45CA",
      application_url: "https://apply.workable.com/j/DF694D45CA/apply",
      published_on: "2026-09-23",
      created_at: "2025-04-22",
      country: "United States",
      city: "New York",
      state: "New York",
      education: "Unspecified",
      experience: "Associate",
      function: "",
      industry: "Hospitality",
      locations: [
        {
          country: "United States",
          countryCode: "US",
          city: "New York",
          region: "New York",
          hidden: false,
        },
      ],
      description:
        "<h3>Redefining how people live.</h3><p>At <strong>Blueground,</strong> we believe that when your base is reliable, the world opens up. Every year, 350 million people move between cities, yet today's housing options haven't caught up.</p><h3>What you will do</h3><ul><li>Run move-ins and maintenance for 400 apartments across Manhattan and Brooklyn.</li><li>Track turnover in Excel and Salesforce.</li><li>Hire and coach a team of six field associates.</li></ul><p>You have 3+ years of experience in property operations.</p>",
    },
    {
      title: "Customer Experience Specialist (Remote)",
      shortcode: "8A1B2C3D4E",
      code: null,
      employment_type: "Part-time",
      telecommuting: true,
      department: "Shared Services",
      url: "https://apply.workable.com/j/8A1B2C3D4E",
      published_on: "2026-10-30",
      created_at: "2026-10-29",
      country: "Greece",
      city: "Athens",
      state: "Attica",
      experience: "Entry level",
      locations: [
        { country: "Greece", countryCode: "GR", city: "Athens", region: "Attica", hidden: false },
        { country: "Portugal", countryCode: "PT", city: "Lisbon", region: "Lisbon", hidden: true },
      ],
      description: "<p>Answer guests by chat and phone in Zendesk.</p>",
    },
    { title: "Broken", description: "" },
  ],
};

export const RECRUITEE_OFFERS = {
  offers: [
    {
      id: 2819200,
      guid: "7cnw3",
      slug: "security-lead",
      title: "Security Lead",
      status: "published",
      company_name: "bunq",
      careers_url: "https://careers.bunq.com/o/security-lead",
      careers_apply_url: "https://careers.bunq.com/o/security-lead/c/new",
      location: "Amsterdam, Noord-Holland, Netherlands",
      city: "Amsterdam",
      country: "Netherlands",
      country_code: "NL",
      remote: false,
      hybrid: true,
      on_site: false,
      department: "Technology",
      employment_type_code: "fulltime_permanent",
      experience_code: "experienced",
      education_code: "bachelor_degree",
      published_at: "2026-11-06 17:01:19 UTC",
      created_at: "2026-11-06 16:41:39 UTC",
      updated_at: "2026-11-09 15:36:12 UTC",
      close_at: null,
      description:
        "<p>Keeping users money and data safe is the job. As our Security Lead, you take end-to-end responsibility for security at bunq. AI is changing the game: attackers move faster, and so must we. You set the roadmap, run the incident drills and work with every team that ships.</p>",
      requirements:
        "<ul><li><p>You have 8+ years of experience in security engineering.</p></li><li><p>You know AWS and Kubernetes.</p></li></ul>",
      tags: ["L5"],
    },
    {
      id: 2819201,
      slug: "customer-support-agent-dutch",
      title: "Customer Support Agent (Dutch)",
      status: "published",
      company_name: "bunq",
      careers_url: "https://careers.bunq.com/o/customer-support-agent-dutch",
      location: "Remote, Netherlands",
      remote: true,
      employment_type_code: "fulltime_fixed_term",
      experience_code: "entry_level",
      published_at: "2026-11-02 09:00:00 UTC",
      close_at: "2026-12-31 23:59:00 UTC",
      description: "<p>Help bunq users by chat in Dutch and English.</p>",
      requirements: "",
    },
    {
      id: 1,
      title: "Draft",
      status: "draft",
      slug: "draft",
      careers_url: "https://careers.bunq.com/o/draft",
    },
  ],
};

export const PERSONIO_FEED = `<?xml version="1.0" encoding="UTF-8"?>

<workzag-jobs>

<position>
    <id>2762189</id>
    <subcompany>1KOMMA5° Technology GmbH</subcompany>
    <office>Remote</office>
    <additionalOffices>
        <office>Berlin</office>
        <office>Hamburg</office>
    </additionalOffices>
    <department>Purchasing &amp; Logistics</department>
    <recruitingCategory>1K5° Holding Technology</recruitingCategory>
    <name>(Senior) Category Manager IT &amp; Software (m/f/d)</name>
    <jobDescriptions>
        <jobDescription>
            <name>Your mission</name>
            <value>
                <![CDATA[<ul><li>Negotiate software contracts with SAP and Salesforce.</li><li>Run tenders &amp; supplier reviews.</li><li>Build the category strategy for IT hardware, software and services across our 70 installer companies.</li><li>Work with finance on budgets and savings tracking.</li></ul>]]>
            </value>
        </jobDescription>
        <jobDescription>
            <name>Your profile</name>
            <value>
                <![CDATA[<p>You have 5+ years of experience in IT procurement.</p>]]>
            </value>
        </jobDescription>
    </jobDescriptions>
    <employmentType>permanent</employmentType>
    <seniority>experienced</seniority>
    <schedule>full-time</schedule>
    <yearsOfExperience>5-7</yearsOfExperience>
    <keywords>Procurement,IT</keywords>
    <occupation>purchasing</occupation>
    <occupationCategory>purchasing_and_logistics</occupationCategory>
    <createdAt>2026-08-21T09:21:49+00:00</createdAt>
</position>

<position>
    <id>2800938</id>
    <subcompany>1KOMMA5° GmbH</subcompany>
    <office>Berlin</office>
    <department>Marketing</department>
    <name>(Junior) SEO &amp; AI Marketing Manager (m/w/d)</name>
    <jobDescriptions></jobDescriptions>
    <employmentType>intern</employmentType>
    <seniority>entry-level</seniority>
    <schedule>full-time</schedule>
    <createdAt>2026-09-17T07:57:12+00:00</createdAt>
</position>

<position>
    <id>not-a-number</id>
    <name>Broken</name>
</position>

</workzag-jobs>
`;

export const JOBICY_PAGE = {
  apiVersion: "2.2.19",
  documentationUrl: "https://jobi.cy/apidocs",
  friendlyNotice:
    "Thanks for using Jobicy API! Please ensure Jobicy is clearly credited with a direct link to the source, and all application buttons redirect to the original job URL provided in this feed.",
  jobCount: 2,
  lastUpdate: "2026-11-09T19:40:24+00:00",
  nextCursor: "AgAAAABq8qm1AAAAAGryIZEAAAAAAAJzyJGStyjV",
  hasMore: false,
  jobs: [
    {
      id: 160713,
      url: "https://jobicy.com/jobs/160713-onboarding-documents-associate",
      jobSlug: "160713-onboarding-documents-associate",
      jobTitle: "Onboarding Documents Associate",
      companyName: "Clipboard",
      jobIndustry: ["Admin & Virtual Assistance"],
      jobType: ["Full-Time"],
      jobGeo: "APAC",
      jobLevel: "Any",
      jobExcerpt: "About Clipboard Our mission is to uplift as many communities as possible.",
      jobDescription:
        '<h3>About <a href="https://jobicy.com/company/clipboard" target="_blank" rel="noopener">Clipboard</a></h3>\n<p>Our app connects healthcare professionals with the workplaces that need them.</p><ul><li>Check nurses\' licences and onboarding documents.</li><li>Answer questions in Zendesk.</li></ul>',
      pubDate: "2026-11-09T19:40:24+00:00",
      salaryMin: 7500,
      salaryMax: 9000,
      salaryCurrency: "USD",
      salaryPeriod: "yearly",
    },
    {
      id: 160712,
      url: "https://jobicy.com/jobs/160712-strategic-account-executive-singapore-2",
      jobTitle: "Strategic Account Executive - Singapore",
      companyName: "GitLab",
      jobType: ["Full-Time"],
      jobGeo: "Anywhere",
      jobLevel: "Senior",
      jobDescription:
        "<p>Sell GitLab to enterprise accounts. You know Salesforce and MEDDPICC.</p>",
      pubDate: "2026-11-09T19:40:01+00:00",
    },
    { id: 1, jobTitle: "Broken", companyName: "Acme", url: "" },
  ],
};

// Trimmed from NVIDIA's career site (nvidia.wd5/NVIDIAExternalCareerSite), read 2026-11-22.
const workdayFacet = (descriptor: string, id: string, count: number) => ({ descriptor, id, count });

export const WORKDAY_LIST = {
  total: 2000,
  jobPostings: [
    { bulletFields: ["JR2029716"] },
    {
      title: "DevOps and Automation Engineer – ICPE",
      externalPath: "/job/Israel-Yokneam/DevOps-and-Automation-Engineer---ICPE_JR2025436-1",
      locationsText: "Israel, Yokneam",
      postedOn: "Posted Today",
      bulletFields: ["JR2025436"],
    },
  ],
  facets: [
    {
      facetParameter: "jobFamilyGroup",
      descriptor: "Job Category",
      values: [workdayFacet("Engineering", "0c40f6bd1d8f10ae43ffaefd46dc7e78", 1644)],
    },
    {
      facetParameter: "locationMainGroup",
      values: [
        {
          facetParameter: "locationHierarchy2",
          descriptor: "Location Type",
          values: [
            workdayFacet("Office", "0c3f5f117e9a0101f6422f0fe79d0000", 2504),
            workdayFacet("Remote", "0c3f5f117e9a0101f63dc469c3010000", 553),
          ],
        },
        {
          facetParameter: "locationHierarchy1",
          descriptor: "Locations",
          values: [
            workdayFacet("Brazil", "2fcb99c455831013ea5298c9e1f63230", 1),
            workdayFacet("India", "2fcb99c455831013ea52b82135ba3266", 236),
            workdayFacet("Israel", "2fcb99c455831013ea52bbe14cf9326c", 386),
            workdayFacet("United Kingdom", "2fcb99c455831013ea52f785717432d2", 35),
            workdayFacet("United States", "2fcb99c455831013ea52fb338f2932d8", 1378),
          ],
        },
        {
          facetParameter: "locations",
          descriptor: "Sites",
          values: [
            workdayFacet("UK, Remote", "91336993fab910af6d6f4954559cc126", 29),
            workdayFacet("US, CA, Santa Clara", "91336993fab910af6d702fae0bb4c2e8", 1267),
          ],
        },
      ],
    },
  ],
  userAuthenticated: false,
};

export const WORKDAY_TARGET_PAGE = {
  total: 3,
  jobPostings: [
    {
      title: "AI Natives Sales Account Manager - UK",
      externalPath: "/job/UK-Remote/AI-Natives-Sales-Account-Manager---UK_JR2024148",
      locationsText: "UK, Remote",
      postedOn: "Posted 2 Days Ago",
      bulletFields: ["JR2024148"],
    },
    {
      title: "Senior Software Engineer, Deep Learning Inference",
      externalPath:
        "/job/US-CA-Santa-Clara/Senior-Software-Engineer--Deep-Learning-Inference_JR2028811",
      locationsText: "US, CA, Santa Clara",
      postedOn: "Posted 30+ Days Ago",
      bulletFields: ["JR2028811"],
    },
  ],
  facets: [],
  userAuthenticated: false,
};

export const WORKDAY_TARGET_NEXT = {
  total: 0,
  jobPostings: [
    {
      title: "Senior Technical Trainer and Content Developer, AI Compute Systems",
      externalPath:
        "/job/Israel-Tel-Aviv/Senior-Technical-Trainer-and-Content-Developer--AI-Compute-Systems_JR2030101",
      locationsText: "3 Locations",
      postedOn: "Posted Yesterday",
      bulletFields: ["JR2030101"],
    },
  ],
  facets: [],
  userAuthenticated: false,
};

export const WORKDAY_OTHER_PAGE = {
  total: 1,
  jobPostings: [WORKDAY_LIST.jobPostings[1]],
  facets: [],
  userAuthenticated: false,
};

const NVIDIA_INTRO =
  "<p>NVIDIA has been transforming computer graphics, PC gaming, and accelerated computing for more than 25 years. It’s a unique legacy of innovation that’s fueled by great technology—and amazing people.</p>";

export const WORKDAY_JOB_UK = {
  jobPostingInfo: {
    id: "0c030361651510279c98d70ba7ae0000",
    title: "AI Natives Sales Account Manager - UK",
    jobDescription: `${NVIDIA_INTRO}<p><b>What you’ll be doing:</b></p><ul><li>Own the relationship with AI-native companies across the UK.</li><li>Build account plans in Salesforce and forecast quarterly revenue.</li></ul><p><b>What we need to see:</b></p><ul><li>8+ years of enterprise sales experience.</li></ul>`,
    location: "UK, Remote",
    postedOn: "Posted 2 Days Ago",
    startDate: "2026-11-20",
    timeType: "Full time",
    jobReqId: "JR2024148",
    jobPostingId: "AI-Natives-Sales-Account-Manager---UK_JR2024148",
    jobPostingSiteId: "NVIDIAExternalCareerSite",
    country: { descriptor: "United Kingdom", id: "29247e57dbaf46fb855b224e03170bc7" },
    canApply: true,
    posted: true,
    jobRequisitionLocation: {
      descriptor: "UK, Remote",
      country: {
        descriptor: "United Kingdom",
        id: "29247e57dbaf46fb855b224e03170bc7",
        alpha2Code: "GB",
      },
    },
    externalUrl:
      "https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite/job/UK-Remote/AI-Natives-Sales-Account-Manager---UK_JR2024148",
  },
  hiringOrganization: { name: "NVIDIA Ltd.", url: "" },
  similarJobs: [],
  userAuthenticated: false,
};

export const WORKDAY_JOB_ISRAEL = {
  jobPostingInfo: {
    id: "ce47257d2428104294531f15cae30000",
    title: "Senior Technical Trainer and Content Developer, AI Compute Systems",
    jobDescription: `${NVIDIA_INTRO}<p>Design hands-on training for GPU clusters, Kubernetes and Slurm.</p>`,
    location: "Hof HaCarmel Campus",
    additionalLocations: ["Israel, Raanana", "Israel, Yokneam"],
    postedOn: "Posted Yesterday",
    startDate: "2026-11-21",
    timeType: "Full time",
    jobReqId: "JR2030101",
    country: { descriptor: "Israel", id: "084562884af243748dad7c84c304d89a" },
    canApply: true,
    jobRequisitionLocation: {
      descriptor: "Israel, Tel Aviv",
      country: { descriptor: "Israel", id: "084562884af243748dad7c84c304d89a", alpha2Code: "IL" },
    },
  },
  hiringOrganization: { name: "IL00 Mellanox Technologies, Ltd.", url: "" },
  similarJobs: [],
  userAuthenticated: false,
};

export const WORKDAY_ROBOTS = [
  "Sitemap: https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite/siteMap.xml",
  "",
  "User-agent: *",
  "Allow: /NVIDIAExternalCareerSite/",
  "Disallow: /NVIDIAExternalCareerSiteResearch/",
  "Disallow: /talentcommunity/",
  "Disallow: /refreshFacet/",
].join("\n");

// Trimmed from Gem's job board API (function-health and nominal), read 2026-11-23.
export const GEM_BOARD = [
  {
    id: "am9icG9zdDp51wm2xDbpq2IlLL0WGfgH",
    title: "Research Scientist, Medical World Models",
    absolute_url: "https://jobs.gem.com/function-health/am9icG9zdDp51wm2xDbpq2IlLL0WGfgH",
    location: { name: "United States - Remote" },
    location_type: "remote",
    employment_type: "full_time",
    first_published_at: "2026-09-21T15:24:33.168Z",
    created_at: "2026-03-31T14:00:14.381Z",
    offices: [
      { location: { name: "United States - Remote" } },
      { location: { name: "Canada - Remote" } },
    ],
    content:
      "<h2><strong>Our mission</strong></h2><div><span>Function Health’s mission is to empower people to live longer, healthier lives through proactive, data-driven healthcare.</span></div>",
    content_plain:
      "Our mission\nFunction Health’s mission is to empower people to live longer, healthier lives through proactive, data-driven healthcare.",
  },
  {
    id: "am9icG9zdDqriogNmq5bb41RdlSlBulk",
    title: "Software Engineer - Internship (Summer 2027) ",
    absolute_url: "https://jobs.gem.com/nominal/am9icG9zdDqriogNmq5bb41RdlSlBulk",
    location: { name: "New York, United States" },
    location_type: "in_office",
    employment_type: "intern",
    first_published_at: "2026-09-10T16:49:09.881Z",
    created_at: "2026-09-10T16:34:35.334Z",
    offices: [
      { location: { name: "New York, United States" } },
      { location: { name: "Los Angeles, United States" } },
      { location: { name: "Austin, United States" } },
    ],
    content:
      "<div><strong>About Nominal</strong></div><div>Nominal is building the Hardware Intelligence Platform for engineers.</div>",
    content_plain:
      "About Nominal\nNominal is building the Hardware Intelligence Platform for engineers.",
  },
  { id: "no-link", title: "Dropped: no link" },
];

// Trimmed from Pinpoint's postings feed (nypl.pinpointhq.com/postings.json), read 2026-11-23.
export const PINPOINT_FEED = {
  data: [
    {
      id: "617104",
      title: "Associate Manager, Teen Technology and Design",
      url: "https://nypl.pinpointhq.com/en/postings/9b356571-ecbc-4542-a432-06734cab6932",
      employment_type: "full_time",
      workplace_type: "hybrid",
      deadline_at: null,
      description:
        "<div><!--block--><strong>Overview</strong></div><div><!--block-->As part of the Young Adult Programs &amp; Services team, the Teen Technology and Design team supports digital media education for teens.</div>",
      key_responsibilities:
        "<div><!--block--><strong>Required Education &amp; Certifications</strong></div><ul><li><!--block-->Master’s Degree in Education, Library Sciences, Digital Media, Computer Science, or a related field</li></ul>",
      skills_knowledge_expertise: "",
      benefits: "",
      location: { name: "Stephen A. Schwarzman Building", city: "New York", province: "New York" },
    },
    {
      id: "592900",
      title: "Manager, Visual Materials Cataloging",
      url: "https://nypl.pinpointhq.com/en/postings/a433c617-12eb-41a2-acd2-d3cf960387ee",
      employment_type: "permanent_part_time",
      workplace_type: "onsite",
      deadline_at: "2026-11-29T23:59:59-05:00",
      description:
        "<div><!--block--><strong>Overview</strong><br>For more than 125 years, The New York Public Library has been an essential provider of books, information, ideas, and education.</div>",
      key_responsibilities: "",
      skills_knowledge_expertise: "",
      benefits: "",
      location: { name: "Library Services Center", city: "Long Island City", province: "New York" },
    },
    {
      id: "1",
      title: "Dropped: another company's link",
      url: "https://elsewhere.pinpointhq.com/en/postings/1",
    },
  ],
};

// Trimmed from Nutanix's Jobvite feed (app.jobvite.com/CompanyJobs/Xml.aspx?c=qKr9VfwZ), read 2026-11-23.
export const JOBVITE_FEED = `<?xml version="1.0" encoding="UTF-8"?><result><job><id>oUQKAfwO</id><externalJobPostingId>oUQKAfwO-CtniVfwN</externalJobPostingId><title>Finance Manager</title><requisitionid>32541</requisitionid><category>Accounting &amp; Finance</category><jobtype>Full-Time</jobtype><region>AMER</region><location>San Jose, CA, United States</location><date>10/5/2026</date><detail-url><![CDATA[http://app.jobvite.com/CompanyJobs/Job.aspx?c=qKr9VfwZ&j=oUQKAfwO]]></detail-url><apply-url><![CDATA[http://app.jobvite.com/CompanyJobs/Careers.aspx?c=qKr9VfwZ&j=oUQKAfwO&k=Apply]]></apply-url><description>&lt;p&gt;&lt;strong&gt;About Nutanix&lt;/strong&gt;&lt;/p&gt;&lt;p&gt;Lead FP&amp;amp;A for the Americas sales team.&lt;/p&gt;</description><briefdescription></briefdescription></job><job><id>oA7SAfwT</id><externalJobPostingId>oA7SAfwT-CM6EWfwc</externalJobPostingId><title>Senior Tax Manager</title><requisitionid>32766</requisitionid><category>Accounting &amp; Finance</category><jobtype>Full-Time</jobtype><region>AMER</region><location>United States, United States</location><date>10/28/2026</date><detail-url><![CDATA[http://app.jobvite.com/CompanyJobs/Job.aspx?c=qKr9VfwZ&j=oA7SAfwT]]></detail-url><apply-url><![CDATA[http://app.jobvite.com/CompanyJobs/Careers.aspx?c=qKr9VfwZ&j=oA7SAfwT&k=Apply]]></apply-url><description>&lt;p&gt;The Senior Tax Manager will be a part of Nutanix's tax team.&lt;/p&gt;</description><briefdescription></briefdescription></job><job><id>oO81Afwh-CKFBVfwF</id><title>AI Agent Engineer (Brazil)</title><jobtype>Full-Time</jobtype><location>Brasília, Brazil</location><date>11/3/2026</date><detail-url><![CDATA[http://app.jobvite.com/CompanyJobs/Job.aspx?c=qKr9VfwZ&j=oO81Afwh]]></detail-url><description>&lt;p&gt;Build AI agents.&lt;/p&gt;</description></job><job><id>zz1</id><title>Dropped: bad id</title><detail-url><![CDATA[http://app.jobvite.com/CompanyJobs/Job.aspx?c=qKr9VfwZ&j=zz1]]></detail-url></job><job><id>oOther01</id><title>Dropped: another company's link</title><detail-url><![CDATA[http://app.jobvite.com/CompanyJobs/Job.aspx?c=other&j=oOther01]]></detail-url></job></result>`;

// The example answer in USAJOBS's API reference (developer.usajobs.gov/api-reference/get-api-search), read 2026-11-23; a real call needs a registered key.
export const USAJOBS_PAGE = {
  LanguageCode: "EN",
  SearchParameters: {},
  SearchResult: {
    SearchResultCount: 25,
    SearchResultCountAll: 100,
    SearchResultItems: [
      {
        MatchedObjectId: "21947200",
        MatchedObjectDescriptor: {
          PositionID: "SW62210-05-1716110PB411413H",
          PositionTitle: "IT SPECIALIST (INFOSEC/NETWORK)",
          PositionURI: "https://www.usajobs.gov/GetJob/ViewDetails/21947200",
          ApplyURI: [
            "https://www.usajobs.gov/GetJob/ViewDetails/21947200?PostingChannelID=RESTAPI",
          ],
          PositionLocationDisplay: "Point Loma Complex, San Diego, California",
          PositionLocation: [
            {
              LocationName: "Point Loma Complex, San Diego, California",
              CountryCode: "United States",
              CountrySubDivisionCode: "California",
              CityName: "Point Loma Complex, San Diego, California",
              Longitude: -117.194382,
              Latitude: 32.7042961,
            },
          ],
          OrganizationName: "Space and Naval Warfare Systems Command",
          DepartmentName: "Department of the Navy",
          JobCategory: [
            { Name: "Information Technology", Code: "2200" },
            { Name: "Information Technology Management", Code: "2210" },
          ],
          JobGrade: [{ Code: "NO" }],
          PositionSchedule: [{ Name: "Full Time", Code: "1" }],
          PositionOfferingType: [{ Name: "Permanent", Code: "15317" }],
          QualificationSummary: "...",
          PositionRemuneration: [
            {
              MinimumRange: "92108",
              MaximumRange: "119746",
              RateIntervalCode: "PA",
              Description: "Per Year",
            },
          ],
          PositionStartDate: "2016-06-05T00:00:00Z",
          PositionEndDate: "2016-12-01T00:00:00Z",
          PublicationStartDate: "2016-06-05T00:00:00Z",
          ApplicationCloseDate: "2016-12-01T00:00:00Z",
          UserArea: {
            Details: {
              MajorDuties: "Major Duties and Responsibilities: ...",
              Education: "EDUCATION: ...",
              Requirements: "",
              KeyRequirements: [],
              JobSummary: "...",
              WhoMayApply: { Name: "United States Citizens", Code: "15514" },
              LowGrade: "05",
              HighGrade: "05",
            },
            IsRadialSearch: false,
          },
        },
        RelevanceRank: 0.0,
      },
    ],
  },
};

// Shaped like a careers site's jobs.rss (support.teamtailor.com/en/articles/11171756-rss-feed-how-to-guide).
export const TEAMTAILOR_FEED = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:tt="https://teamtailor.com/locations">
  <channel>
    <title>Acme</title>
    <description/>
    <link>https://acme.teamtailor.com/jobs</link>
    <item>
      <title>Backend Engineer &amp; Platform</title>
      <description>&lt;p&gt;Build &lt;strong&gt;our API&lt;/strong&gt;.&lt;/p&gt;</description>
      <pubDate>Wed, 16 Dec 2026 13:55:49 +0100</pubDate>
      <link>https://careers.acme.com/jobs/8896098-backend-engineer</link>
      <remoteStatus>hybrid</remoteStatus>
      <guid>074d88de-16d9-4250-a198-0bd53154d8b1</guid>
      <tt:locations>
        <tt:location>
          <tt:name>Stockholm HQ</tt:name>
          <tt:city>Stockholm</tt:city>
          <tt:country>Sweden</tt:country>
        </tt:location>
        <tt:location>
          <tt:name>Berlin</tt:name>
          <tt:city>Berlin</tt:city>
          <tt:country>Germany</tt:country>
        </tt:location>
      </tt:locations>
    </item>
    <item>
      <title>Support Specialist</title>
      <description><![CDATA[<p>Help customers.</p>]]></description>
      <pubDate>Mon, 14 Dec 2026 09:00:00 +0000</pubDate>
      <link>https://acme.teamtailor.com/jobs/7001-support-specialist</link>
      <remoteStatus>fully</remoteStatus>
      <guid>5b1c</guid>
      <tt:locations/>
    </item>
    <item>
      <title></title>
      <link>https://acme.teamtailor.com/jobs/7002-x</link>
    </item>
  </channel>
</rss>`;

// Shaped like a careers site's Atom feed at feed.homerun.co/{subdomain}.
export const HOMERUN_FEED = `<?xml version="1.0" encoding="UTF-8" ?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title type="text">Werken bij Acme</title>
  <id>https://acme.homerun.co/</id>
  <updated>2026-12-10T13:46:28+00:00</updated>
  <entry>
    <author><name>Werken bij Acme</name></author>
    <title type="text">Information Designer</title>
    <link rel="alternate" type="text/html" href="https://acme.homerun.co/information-designer-4"></link>
    <id>job_mRVSbHayjW1XUkHdS2C0</id>
    <content type="html"><![CDATA[We&#039;re looking for a Information Designer at Acme.]]></content>
    <description type="html"><![CDATA[<h2>Acme zoekt een information designer</h2><p>Hoi toekomstige collega</p>]]></description>
    <department><name>Beeldredactie</name></department>
    <location><name>Amsterdam</name></location>
    <type><name>Part-time</name></type>
    <updated>2026-12-10 13:46:28</updated>
  </entry>
  <entry>
    <title type="text">No link</title>
    <id>job_x</id>
  </entry>
</feed>`;
