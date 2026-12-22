import {
  aboutWhat,
  isGeneric,
  isProduct,
  namesHard,
  namesOther,
  technical,
} from "../job-titles/software";
import { englishTitle } from "../job-titles/translate";
import type { RoleFamily } from "../types";

// The role is the title's first part with a named kind ("Software Engineer, Compliance" is engineering). Software and
// IT are told from other engineers in job-titles/software.ts.
const FAMILY_RULES: readonly (readonly [RoleFamily, RegExp])[] = [
  [
    "design",
    /\b(?:designer|design (?:lead|manager|director)|ux|ui\/ux|user research(?:er)?|design researcher|illustrator|art director)\b|^design$/g,
  ],
  [
    "marketing",
    /\b(?:marketing(?: engineer| support(?: \w+)?)?|marketer|growth (?:manager|lead|marketer)|seo|sem|content (?:writer|strategist|lead|manager|designer)|copywriter|brand (?:manager|lead|strategist)|communications|social media|demand gen\w*|lifecycle|pr manager)\b/g,
  ],
  [
    "sales",
    /\b(?:(?:sales|presales|pre-sales)(?: \w+)? engineer(?:ing)?|(?:gtm|go[- ]to[- ]market) engineer(?:ing)?|sales|presales|pre-sales|account (?:executive|manager)|ae|sdr|bdr|business develop(?:ment|er)|account director|partnerships?|revenue|go[- ]to[- ]market|gtm)\b/g,
  ],
  [
    "data",
    /\b(?:data (?:scientist|science|(?:quality )?analyst|analytics|engineer(?:ing)?|architect)|analytics(?: engineer)?|machine learning(?: engineer(?:ing)?)?|(?:ml(?:ops)?|ai|ai\/ml|bi) engineer(?:ing)?|research scientist|applied scientist|statistician|(?:gis|geospatial)(?: data)? (?:analyst|specialist|technician|scientist)|business intelligence(?: developer| engineer)?|bi (?:analyst|developer)|quantitative|quant)\b/g,
  ],
  [
    "product",
    /\b(?:product (?:manager|owner|lead|director|management)|pm|head of product|vp,? product|chief product)\b|^product(?: management)?$/g,
  ],
  [
    "support",
    /\b(?:support(?: engineer| specialist| analyst| technician)?|customer success(?: engineer)?|customer experience|success manager|implementation (?:manager|specialist|consultant)|onboarding|technical account manager|help ?desk|service desk)\b/g,
  ],
  [
    "people",
    /\b(?:recruit(?:er|ing|ment)|talent|people (?:partner|operations|ops|team|business partner)|hr|human resources|sourcer)\b/g,
  ],
  [
    "finance",
    /\b(?:finance|financial|accountant|accounting|(?<!\b(?:inventory|stocks?|stores|production|manufacturing|transport|traffic|pest|maintenance|document|quality|materials?|fleet|warehouse|logistics|planning|operations?|product|flight|network|system|mrp|crew|security|parts|package|train) )controller|fp&a|tax(?: compliance)?|payroll|treasury|audit(?:or)?|bookkeep\w*|billing specialist|accounts? (?:payable|receivable)|equity administration|stock (?:plan|administration)|credit analyst|underwrit\w*)\b/g,
  ],
  [
    "legal",
    /\b(?:counsel|legal(?: engineer(?:ing)?)?|lawyer|attorney|paralegal|compliance|privacy officer|kyc|aml|sanctions)\b/g,
  ],
  ["operations", /\b(?:chief of staff|office manager|executive assistant)\b/g],
];

// Words that name a kind only when nothing more specific does ("Recruiting Coordinator" is people).
const GENERIC_RULES: readonly (readonly [RoleFamily, RegExp])[] = [
  [
    "operations",
    /\b(?:operations|ops|program manager|project manager|strategy|business analyst|coordinator|administrator)\b/g,
  ],
  ["marketing", /\b(?:ads|paid media|media (?:buyer|plann(?:er|ing)|strategist)|campaigns?)\b/g],
  ["people", /\b(?:benefits|compensation|workplace)\b/g],
  ["sales", /\b(?:relationship manager|country manager|account lead)\b/g],
  [
    "data",
    /\b(?:data (?:manager|management|lead|governance|quality|strategy|steward(?:ship)?|solutions?|insights?|annotat(?:or|ion)|label(?:er|ing))|(?:ai|artificial intelligence|gen ?ai)(?: (?:and |& )?automation)? (?:lead|evaluator|manager|specialist|strategist|strategy|consultant|expert|governance|transformation|adoption|enablement|solutions?|research(?:er)?|intern|trainer))\b/g,
  ],
];

const TITLE_PARTS = /\s+[-–—|@•·:]\s+|\s+at\s+|\s*@\s*|\s*[,;|[\]{}]\s*/;
const BRACKETED = /\(([^)]*)\)/g;

type Rules = readonly (readonly [RoleFamily, RegExp])[];

type Named = { family: RoleFamily; end: number };

// Within a part the head noun wins ("Python Finance Developer" is engineering); a tie goes to the earlier rule.
function lastNamed(text: string, rules: Rules): Named | null {
  let best: Named | null = null;
  for (const [family, rule] of rules) {
    for (const match of text.matchAll(rule)) {
      const end = match.index + match[0].length;
      if (!best || end > best.end) best = { family, end };
    }
  }
  return best;
}

export type TitleRole = {
  family: RoleFamily | null;
  // An engineer the title doesn't call a software one: of something else, or of what it leaves unsaid.
  engineer?: "other" | "unsaid";
  // A later part of the title says software: the job, unless the first names another.
  late?: true;
};
// "Cyber Security - Account Executive"
const SELLS_OR_HIRES =
  /\b(?:account (?:executive|manager)|sales (?:manager|executive|representative|director)|recruiter)\b/;
const DATA_WORDS = /\bdata\b|\banalytics\b|\bmachine learning\b/;
const NO_ROLE: TitleRole = { family: null };

// A title in another language is read in its English words first ("Gerente de Ventas").
export function titleRole(title: string): TitleRole {
  const english = englishTitle(title);
  const read = english === title ? NO_ROLE : roleOf(english);
  return read === NO_ROLE ? roleOf(title) : read;
}

export const roleFamily = (title: string): RoleFamily | null => titleRole(title).family;

function roleOf(title: string): TitleRole {
  const text = title.toLowerCase();
  const asides = [...text.matchAll(BRACKETED)].map((match) => match[1]!);
  const parts = [...text.replace(BRACKETED, " ").split(TITLE_PARTS), ...asides]
    .map((part) => part.trim())
    .filter((part) => /[^\d\s.,#+-]/.test(part));
  let generic = true;
  let other = false;
  let late: true | undefined;
  let vague = true;
  for (const [i, part] of parts.entries()) {
    const tech = other ? null : technical(part);
    const named = lastNamed(part, FAMILY_RULES);
    // "Technical Writer - Cybersecurity" names its job first.
    if (tech?.about && !generic) late ||= (vague && i < parts.length - asides.length) || undefined;
    else if (tech?.about && parts.slice(i + 1).some((later) => SELLS_OR_HIRES.test(later)))
      continue;
    else if (tech && (tech.sure || !named || tech.end > named.end)) {
      const of =
        tech.kind === "software"
          ? "soft"
          : tech.hard
            ? "hard"
            : (aboutWhat(parts.join(" ")) ?? (tech.founding ? "soft" : null));
      // "Data Scientist Engineer"
      if (!of && named?.family === "data" && DATA_WORDS.test(part)) return { family: "data" };
      return of === "soft"
        ? { family: "engineering" }
        : { family: null, engineer: of === "hard" ? "other" : "unsaid" };
    }
    if (named) return { family: named.family };
    generic &&= isGeneric(part);
    other ||= namesOther(part);
    vague &&= !namesHard(part) && !GENERIC_RULES.some(([, rule]) => part.search(rule) !== -1);
  }
  // "Manager, IT Operations"
  if (parts[1] && isGeneric(parts[0]!) && technical(`${parts[0]} ${parts[1]}`)?.kind === "software")
    return { family: "engineering" };
  if (parts[0] && isProduct(parts[0])) return { family: "engineering" };
  const named = GENERIC_RULES.find(([, rule]) => text.search(rule) !== -1)?.[0] ?? null;
  if (late) return { family: named, late };
  return named ? { family: named } : NO_ROLE;
}

const OFFICE = [
  "11-",
  "13-",
  "15-",
  "19-3",
  "23-",
  "27-1",
  "27-3",
  "41-1012",
  "41-3",
  "41-4",
  "41-9",
  "41-X",
  "43-",
];
const FAMILY_OCCUPATIONS: Record<RoleFamily, readonly string[]> = {
  engineering: ["15-", "17-2061", "17-2072", "11-3021", "11-9041"],
  data: OFFICE,
  design: [...OFFICE, "27-4"],
  product: OFFICE,
  marketing: [...OFFICE, "27-4"],
  sales: OFFICE,
  support: OFFICE,
  operations: OFFICE,
  people: OFFICE,
  finance: OFFICE,
  legal: OFFICE,
};

// Skills that point at one kind of role; the rest (Python, SQL, Excel, Jira) are shared by many.
export const SKILL_FAMILIES: Partial<Record<RoleFamily, readonly string[]>> = {
  engineering: [
    "Java",
    "JavaScript",
    "TypeScript",
    "Go",
    "Rust",
    "Ruby",
    "PHP",
    "Kotlin",
    "Swift",
    "Objective-C",
    "C",
    "C++",
    "C#",
    "Elixir",
    "Erlang",
    "Haskell",
    "Clojure",
    "OCaml",
    "Dart",
    "Elm",
    "Lua",
    "Perl",
    "Solidity",
    "Bash",
    "PowerShell",
    "React",
    "React Native",
    "Next.js",
    "Vue",
    "Nuxt",
    "Angular",
    "Svelte",
    "Redux",
    "Webpack",
    "Vite",
    "HTML",
    "CSS",
    "Sass",
    "Tailwind CSS",
    "Storybook",
    "Jest",
    "Cypress",
    "Playwright",
    "Selenium",
    "Three.js",
    "WebGL",
    "WebAssembly",
    "iOS",
    "Android",
    "SwiftUI",
    "Jetpack Compose",
    "Flutter",
    "Node.js",
    "NestJS",
    "Express.js",
    "Django",
    "Flask",
    "FastAPI",
    "Spring Boot",
    "Ruby on Rails",
    "Laravel",
    ".NET",
    "GraphQL",
    "gRPC",
    "REST",
    "Microservices",
    "Distributed systems",
    "System design",
    "Serverless",
    "RabbitMQ",
    "Kafka",
    "Redis",
    "PostgreSQL",
    "MySQL",
    "SQLite",
    "MongoDB",
    "DynamoDB",
    "Cassandra",
    "Elasticsearch",
    "Terraform",
    "Pulumi",
    "Ansible",
    "Docker",
    "Kubernetes",
    "Helm",
    "CI/CD",
    "GitHub Actions",
    "Jenkins",
    "CircleCI",
    "Git",
    "Linux",
    "Nginx",
    "Prometheus",
    "Grafana",
    "OpenTelemetry",
    "Penetration testing",
    "OWASP",
    "Threat modeling",
  ],
  data: [
    "R",
    "MATLAB",
    "Julia",
    "Snowflake",
    "BigQuery",
    "Redshift",
    "Databricks",
    "dbt",
    "Airflow",
    "Spark",
    "Flink",
    "Hadoop",
    "ETL",
    "Data modeling",
    "Data warehousing",
    "Tableau",
    "Looker",
    "Power BI",
    "Pandas",
    "NumPy",
    "Jupyter",
    "Statistics",
    "SAS",
    "SPSS",
    "Machine learning",
    "Deep learning",
    "PyTorch",
    "TensorFlow",
    "scikit-learn",
    "Keras",
    "NLP",
    "Computer vision",
    "Hugging Face",
    "MLOps",
    "Reinforcement learning",
  ],
  design: [
    "Figma",
    "Sketch",
    "Adobe XD",
    "Photoshop",
    "Illustrator",
    "InDesign",
    "After Effects",
    "Framer",
    "Webflow",
    "Prototyping",
    "Wireframing",
    "User research",
    "Usability testing",
    "Design systems",
    "Interaction design",
    "Motion design",
  ],
  product: ["Roadmapping", "Amplitude", "Mixpanel", "A/B testing"],
  marketing: [
    "SEO",
    "SEM",
    "Google Ads",
    "Google Analytics",
    "HubSpot",
    "Marketo",
    "Content marketing",
    "Copywriting",
    "Email marketing",
    "Lifecycle marketing",
    "Performance marketing",
    "Marketing automation",
  ],
  sales: ["Salesforce", "Salesloft", "MEDDICC", "CRM"],
  support: ["Zendesk", "Intercom", "Freshdesk"],
  finance: ["Financial modeling", "FP&A", "GAAP", "IFRS", "NetSuite", "QuickBooks"],
};

const FAMILY_OF_SKILL = new Map(
  Object.entries(SKILL_FAMILIES).flatMap(([family, skills]) =>
    skills.map((skill) => [skill, family as RoleFamily] as const),
  ),
);

const SKILLS_GUESS = { least: 3, lead: 2 } as const;

// Only a clear lead counts: three or more skills of one kind, at least twice the next kind's.
export function skillsFamily(skills: readonly string[]): RoleFamily | null {
  const counts = new Map<RoleFamily, number>();
  for (const skill of new Set(skills)) {
    const family = FAMILY_OF_SKILL.get(skill);
    if (family) counts.set(family, (counts.get(family) ?? 0) + 1);
  }
  const [first, second] = [...counts].sort((a, b) => b[1] - a[1]);
  if (!first || first[1] < SKILLS_GUESS.least) return null;
  return !second || first[1] >= SKILLS_GUESS.lead * second[1] ? first[0] : null;
}

// How far a skill says that a job makes software (or works with data). Python and SQL are said in every lab too, so
// together they count for two at most.
const MOST_COMMON = 2;
// One of these is as good as all: a sales post names every cloud, a lender's both phones.
const ALIKE = [
  ["AWS", "Azure", "Google Cloud"],
  ["iOS", "Android"],
  ["HTML", "CSS", "Sass"],
  ["SOC 2", "ISO 27001"],
] as const;
const SKILL_POINTS = new Map<
  string,
  readonly ["software" | "common" | "data" | "physical", number]
>();
for (const [kind, points, skills] of [
  [
    "software",
    4,
    "Distributed systems,Kubernetes,Kafka,Microservices,React,Next.js,Node.js,Terraform,PostgreSQL,SIEM,Splunk,Penetration testing,OWASP,Spring Boot,Django,LangChain,Serverless,GraphQL",
  ],
  [
    "software",
    2,
    "AWS,Azure,Google Cloud,Docker,Pulumi,Ansible,Helm,CI/CD,GitHub Actions,Jenkins,CircleCI,Java,JavaScript,React Native,Nuxt,Angular,Svelte,Redux,Webpack,Vite,Tailwind CSS,Sass,HTML,CSS,NestJS,Express.js,Flask,FastAPI," +
      "Ruby on Rails,Laravel,.NET,ASP.NET,gRPC,REST,RabbitMQ,Redis,MySQL,SQLite,MongoDB,DynamoDB,Cassandra,Elasticsearch,OpenSearch,ClickHouse,Nginx,Prometheus,Grafana,OpenTelemetry,Datadog,Threat modeling,IAM,SOC 2,ISO 27001," +
      "PowerShell,Kotlin,Swift,Scala,Rust,Elixir,Erlang,Haskell,Clojure,PHP,Ruby,Bash,iOS,Android,SwiftUI,Jetpack Compose,Flutter,Dart,Cypress,Playwright,Jest,Storybook,Three.js,WebGL,WebAssembly,LLMs,RAG",
  ],
  ["common", 1, "Python,SQL,TypeScript,Linux,Git,Go,C#,Scrum,Data modeling"],
  [
    "data",
    2,
    "Machine learning,Deep learning,PyTorch,TensorFlow,Keras,scikit-learn,NLP,Computer vision,Reinforcement learning,MLOps,Hugging Face,Spark,dbt,Hadoop,Redshift,ETL,Pandas,NumPy,Jupyter,Data warehousing,Snowflake,Databricks,BigQuery",
  ],
  // "InDesign" is also read in "in design", and SEM is a microscope there.
  ["physical", 2, "MATLAB,InDesign,SEM"],
] as const)
  for (const skill of skills.split(",")) SKILL_POINTS.set(skill, [kind, points]);

// The points a post's skills must have where its title says too little: an engineer's of anything, and any other's.
export const ENGINEER_POINTS = 4;
export const ANY_POINTS = 8;

export function technicalFamily(
  skills: readonly string[],
  least: number,
): "engineering" | "data" | null {
  const sum = { software: 0, common: 0, data: 0, physical: 0 };
  const said = new Set(skills);
  if (least === ANY_POINTS)
    for (const group of ALIKE)
      for (const skill of group.filter((one) => said.has(one)).slice(1)) said.delete(skill);
  for (const skill of said) {
    const [kind, points] = SKILL_POINTS.get(skill) ?? ["common", 0];
    sum[kind] += points;
  }
  const software = sum.software - sum.physical;
  const data = sum.data - sum.physical;
  if (data >= least && data >= software) return "data";
  return software > 0 && software + Math.min(sum.common, MOST_COMMON) >= least
    ? "engineering"
    : null;
}

export function familyFits(family: RoleFamily, occupation: string | null): boolean {
  if (occupation === null) return true;
  return FAMILY_OCCUPATIONS[family].some((prefix) => occupation.startsWith(prefix));
}

const PICKED_KIND: Record<RoleFamily, readonly string[]> = {
  engineering: ["15-1", "17-2061", "17-2072", "11-3021", "11-9041"],
  data: ["15-2", "15-1221", "15-124", "13-1161"],
  design: ["27-1", "15-1255"],
  product: ["11-X101", "15-1299.09"],
  marketing: ["11-2011", "11-2021", "11-2032", "11-2033", "27-3"],
  sales: ["41-1012", "41-3", "41-4", "41-9", "41-X102", "11-2022"],
  support: ["43-4", "15-123", "41-X101"],
  operations: ["11-1", "13-1082", "13-1111", "13-1199", "43-6", "43-1011"],
  people: ["13-107", "13-114", "13-1151", "11-31"],
  finance: ["13-2", "11-3031", "43-3", "15-2011"],
  legal: ["23-", "13-1041", "11-9199.02"],
};

const FAMILY_ORDER: readonly RoleFamily[] = [
  "product",
  "design",
  "people",
  "legal",
  "engineering",
  "data",
  "support",
  "marketing",
  "sales",
  "finance",
  "operations",
];

export function familyOfOccupation(occupation: string): RoleFamily | null {
  return (
    FAMILY_ORDER.find((family) =>
      PICKED_KIND[family].some((prefix) => occupation.startsWith(prefix)),
    ) ?? null
  );
}

// A job's kind of role from its occupation alone, by the longest code it starts with: "15-1232" is support, not engineering's "15-1".
export function narrowestFamily(occupation: string): RoleFamily | null {
  let best: RoleFamily | null = null;
  let length = 0;
  for (const family of FAMILY_ORDER) {
    for (const prefix of PICKED_KIND[family]) {
      if (prefix.length > length && occupation.startsWith(prefix)) {
        best = family;
        length = prefix.length;
      }
    }
  }
  return best;
}

export { jobSeniority, minYearsOf, SENIORITY_RANK, seniorityForYears, seniorityOf } from "./level";
