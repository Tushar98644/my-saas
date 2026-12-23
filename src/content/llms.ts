import { ROUTES } from "@/components/site/routes";
import { BRAND } from "@/config/brand";
import { applicationLimit, FREE_JOB_MATCHES, FREE_TEMPLATES, PLANS } from "@/config/plans";
import { fmt } from "@/i18n/format";
import { englishMessages } from "@/i18n/messages";
import { planPrice } from "@/features/billing/lib/prices";
import { CHROME_STORE_URL } from "@/features/extension/lib/store";
import { TEMPLATE_INFO } from "@/features/resume/lib/pdf/templates";
import { TEMPLATE_IDS } from "@/features/resume/lib/schema";
import { absoluteUrl } from "@/lib/seo/urls";
import { ATS_GUIDES, INDEXED_ATS_GUIDES } from "./ats";
import { LANGUAGE_NAMES, type Locale } from "@/i18n/config";
import { localizedPath } from "@/i18n/pages";
import { BLOG_ARTICLES, blogArticlesIn } from "./blog";
import { BLOG_TRANSLATIONS } from "./blog/translations";
import { COMPETITORS } from "./compare";
import { ROLE_EXAMPLES } from "./examples";
import { claudeCodeCommand, noAccountTools } from "./free-tools";
import {
  ATS_INDEX_PAGE,
  BLOG_INDEX_PAGE,
  COMPARE_INDEX_PAGE,
  FREE_TOOLS_PAGE,
  RELATED,
  RESUME_BUILDER_PAGE,
  RESUME_EXAMPLES_PAGE,
  RESUME_TEMPLATES_PAGE,
  STUDENTS_PAGE,
  ABOUT_PAGE,
  TRACKER_PAGE,
  atsGuidePage,
  blogArticlePage,
  comparePage,
  examplePage,
  isServed,
  payAmountPage,
  IN_HAND_HUB_PAGE,
  SALARY_CALCULATOR_PAGE,
  TWO_WEEKS_NOTICE_PAGE,
} from "./pages";
import { amountMeta } from "@/features/salaries/lib/amount-copy";
import { PAY_AMOUNTS, payAmountPath } from "@/features/salaries/lib/amounts";
import { brNet2026 } from "@/features/salaries/lib/br-net";
import { BR_NET_SLUG, BR_NET_WORDS } from "@/features/salaries/lib/br-net-words";
import { decimo2026, ferias2026, fgts2026 } from "@/features/salaries/lib/br-labor";
import { BR_LABOR_SLUG, BR_LABOR_WORDS } from "@/features/salaries/lib/br-labor-words";
import { esNet2026 } from "@/features/salaries/lib/es-net";
import { ES_NET_SLUG, ES_NET_WORDS } from "@/features/salaries/lib/es-net-words";
import {
  AGUINALDO_EXAMPLE,
  FINIQUITO_EXAMPLE,
  mxAguinaldo2026,
  mxFiniquito2026,
} from "@/features/salaries/lib/mx-labor";
import {
  MX_AGUINALDO_SLUG,
  MX_AGUINALDO_WORDS,
  MX_FINIQUITO_SLUG,
  MX_FINIQUITO_WORDS,
} from "@/features/salaries/lib/mx-labor-words";
import { mxNet2026 } from "@/features/salaries/lib/mx-net";
import { MX_NET_SLUG, MX_NET_WORDS } from "@/features/salaries/lib/mx-net-words";
import { IN_LABOUR_META, inLabourPath, lpaMeta, lpaPath } from "@/features/salaries/lib/in-copy";
import { IN_LABOUR_KINDS } from "@/features/salaries/lib/in-labour";
import { IN_LPAS } from "@/features/salaries/lib/in-tax";
import boardMeta from "@/data/texts/en/board-meta.json";
import { BOARD_PATHS, hubAnchor, OTTO_JOBS_MCP_PATH, SEO_PATHS } from "./paths";

export type Link = { title: string; path: string; note: string };

const freeFormats = FREE_TEMPLATES.map((id) => TEMPLATE_INFO[id].name).join(" and ");

export function linkLine(link: Link, base: string): string {
  return `- [${link.title}](${absoluteUrl(link.path, base)}): ${link.note}`;
}

function section(title: string, links: readonly Link[], base: string): string {
  return [`## ${title}`, "", ...links.map((link) => linkLine(link, base))].join("\n");
}

export const LEGAL_LINKS: readonly Link[] = [
  {
    title: "Privacy policy",
    path: ROUTES.privacy,
    note: "What is collected and where resumes are stored.",
  },
  { title: "Terms", path: ROUTES.terms, note: "Terms of service." },
  { title: "Refund policy", path: ROUTES.refunds, note: "Cancelling and refunds." },
  {
    title: "Acceptable use",
    path: ROUTES.acceptableUse,
    note: "What the service may not be used for.",
  },
];

// The tracker page, named as its related link names it.
function toolLinks(): Link[] {
  return [
    { title: RELATED.tracker.title, path: TRACKER_PAGE.path, note: TRACKER_PAGE.description },
  ];
}

// The hub, then each tool it lists that needs no account; templates and examples have their own lines.
export function freeToolLinks(): Link[] {
  const { tools } = englishMessages().freeTools;
  const listed = new Set([RESUME_TEMPLATES_PAGE.path, RESUME_EXAMPLES_PAGE.path]);
  return [
    { title: "Free tools", path: FREE_TOOLS_PAGE.path, note: FREE_TOOLS_PAGE.description },
    ...noAccountTools()
      .filter((tool) => !listed.has(tool.page.path))
      .map((tool) => ({
        title: tools[tool.id].name,
        path: tool.page.path,
        note: tool.page.description,
      })),
    // A second page of the resignation tool, not a hub card of its own.
    ...[TWO_WEEKS_NOTICE_PAGE].filter(isServed).map((page) => ({
      title: page.title,
      path: page.path,
      note: page.description,
    })),
  ];
}

// What the extension does, which parts are free, and where to get it.
export function extensionNote(): string {
  const { chrome } = englishMessages().freeTools;
  const values = { pro: PLANS.pro.name, brand: BRAND.name };
  const install = CHROME_STORE_URL
    ? `Install it from the Chrome Web Store: ${CHROME_STORE_URL}`
    : chrome.soon;
  return [fmt(chrome.summary, values), chrome.submit, fmt(chrome.account, values), install].join(
    " ",
  );
}

// The connector's address and how each client adds it, as docs/mcp.md writes them.
export function mcpNote(base: string): string {
  const { mcp } = englishMessages().freeTools;
  const url = absoluteUrl(OTTO_JOBS_MCP_PATH, base);
  return [
    mcp.intro,
    `Server URL: ${url} (Streamable HTTP, no authentication; always use www).`,
    "Claude: Settings, Connectors, Add custom connector, then paste the URL.",
    "ChatGPT: chatgpt.com/plugins, +, Add custom MCP server, no authentication.",
    `Claude Code: ${claudeCodeCommand(url)}.`,
    mcp.never,
  ].join(" ");
}

// The blog in another language: its own section, each translated article at its own address.
export type TranslatedBlog = { title: string; links: readonly Link[] };

export async function translatedBlogs(): Promise<TranslatedBlog[]> {
  const locales = Object.keys(BLOG_TRANSLATIONS) as Locale[];
  return Promise.all(
    locales.map(async (locale) => ({
      title: `Blog (${LANGUAGE_NAMES[locale]})`,
      links: (await blogArticlesIn(locale)).map((article) => ({
        title: article.title,
        path: localizedPath(locale, blogArticlePage(article).path),
        note: article.description,
      })),
    })),
  );
}

// translated: the blog in other languages (translatedBlogs()), listed after the English blog.
export function llmsTxt(base: string, translated: readonly TranslatedBlog[] = []): string {
  const main: Link[] = [
    { title: "Home: every open job", path: ROUTES.home, note: BRAND.description },
    {
      title: "Companies hiring",
      path: BOARD_PATHS.companies,
      note: boardMeta.companies.description,
    },
    { title: "Job map", path: BOARD_PATHS.map, note: boardMeta.map.description },
    { title: "Salaries", path: BOARD_PATHS.salaries, note: boardMeta.salaries.description },
    {
      title: "Pricing",
      path: ROUTES.pricing,
      note: `What Free and Pro include, in US dollars: Pro is ${planPrice("pro", "week")} for 1 week, ${planPrice("pro", "month")} a month or ${planPrice("pro", "3month")} for 3 months, with every limit written down.`,
    },
    {
      title: "Resume builder",
      path: RESUME_BUILDER_PAGE.path,
      note: RESUME_BUILDER_PAGE.description,
    },
    ...toolLinks(),
    {
      title: "For students and new grads",
      path: STUDENTS_PAGE.path,
      note: `${STUDENTS_PAGE.description} With a short description career centres can copy.`,
    },
    { title: "About Otto Sensei", path: ABOUT_PAGE.path, note: ABOUT_PAGE.description },
    {
      title: "Resume templates",
      path: RESUME_TEMPLATES_PAGE.path,
      note: RESUME_TEMPLATES_PAGE.description,
    },
    {
      title: "Full text",
      path: SEO_PATHS.llmsFull,
      note: "The guides, examples, comparisons, blog articles, pricing, plan limits and FAQs from these pages, in one plain-text file.",
    },
    {
      title: "Markdown copies",
      path: "/index.md",
      note: "Each English page here also comes as plain markdown: add .md to its address, as in /pricing.md or /blog/tell-me-about-yourself.md.",
    },
  ];
  // Each amount page's own answer, so an assistant can quote it.
  const payAmounts: Link[] = isServed(SALARY_CALCULATOR_PAGE)
    ? PAY_AMOUNTS.map((item) => {
        const page = payAmountPage(item);
        const { answer } = amountMeta(englishMessages().salaryCalculator.amount, item, "en");
        return {
          title: page.title,
          path: page.path,
          note: `${answer} Before tax, at 40 hours a week.`,
        };
      })
    : [];
  // Brazil's salário líquido calculator, in Portuguese alone.
  const brl = (value: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "BRL" }).format(value);
  const brazil: Link[] = isServed(SALARY_CALCULATOR_PAGE)
    ? [
        {
          title: BR_NET_WORDS.title,
          path: localizedPath("pt-BR", payAmountPath(BR_NET_SLUG)),
          note: `Gross to net monthly pay for a CLT employee in Brazil in 2026, in Portuguese: INSS, income tax (IRRF) with Lei 15.270/2025's relief up to R$5,000 a month, dependents and other deductions. ${brl(3_000)} gross is ${brl(brNet2026({ gross: 3_000 }).net)} net.`,
        },
        // The five labour calculators (src/lean/pages/salary-br-labor.tsx).
        ...(
          [
            [
              "rescisao",
              "Severance pay (rescisão) for a CLT employee in 2026, in Portuguese: saldo de salário, proportional notice (Lei 12.506/2011), 13th salary, vacation with 1/3, INSS and IRRF on the taxed parts only, and the 40% (or 20% in an acordo) FGTS fine, for dismissal without cause, resignation, just cause and art. 484-A.",
            ],
            [
              "ferias",
              `Vacation pay (férias) in 2026, in Portuguese: days, the constitutional 1/3, selling 10 days (abono, free of INSS and IRRF), INSS and IRRF. 30 days on ${brl(3_000)} are ${brl(ferias2026({ salary: 3_000, days: 30, sell: false }).net)} net.`,
            ],
            [
              "hora-extra",
              "Overtime (hora extra) in 2026, in Portuguese: 50% and 100%, night premium with the 52'30\" hour, the weekly rest (DSR) reflex, on the 220, 210 (42-hour week from 2026-12-16) and 200 divisors.",
            ],
            [
              "fgts",
              `FGTS in 2026, in Portuguese: the 8% monthly deposit (2% for apprentices), an estimated balance with 3% a year (no TR), the 40% and 20% fines and the saque-aniversário table. ${brl(3_000)} for 12 months is about ${brl(fgts2026({ salary: 3_000, months: 12 }).balance)}.`,
            ],
            [
              "decimo-terceiro",
              `13th salary (décimo terceiro) in 2026, in Portuguese: proportional months, the first half by 30 November with no deductions, the second by 20 December with INSS and IRRF (Lei 15.270/2025's reduction applies). ${brl(6_000)} gives ${brl(decimo2026({ salary: 6_000, months: 12 }).net)} net.`,
            ],
          ] as const
        ).map(([kind, note]) => ({
          title: BR_LABOR_WORDS[kind].title,
          path: localizedPath("pt-BR", payAmountPath(BR_LABOR_SLUG[kind])),
          note,
        })),
      ]
    : [];
  // Spain's and Mexico's sueldo neto calculators, in Spanish alone.
  const money = (value: number, currency: string) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency }).format(value);
  const spanish: Link[] = isServed(SALARY_CALCULATOR_PAGE)
    ? [
        {
          title: ES_NET_WORDS.title,
          path: localizedPath("es", payAmountPath(ES_NET_SLUG)),
          note: `Gross to net pay in Spain in 2026, in Spanish: the employee's Seguridad Social (6.5% up to the base máxima) and IRPF withholding by the Agencia Tributaria's 2026 algorithm, 12 or 14 payments and children. ${money(30_000, "EUR")} a year gross is ${money(esNet2026({ gross: 30_000 }).net, "EUR")} net.`,
        },
        {
          title: MX_NET_WORDS.title,
          path: localizedPath("es", payAmountPath(MX_NET_SLUG)),
          note: `Gross to net monthly pay in Mexico in 2026, in Spanish: ISR with the 2026 monthly tariff (Anexo 8 RMF 2026), the subsidio para el empleo and the employee's IMSS quotas. ${money(10_000, "MXN")} a month gross is ${money(mxNet2026({ gross: 10_000 }).net, "MXN")} net.`,
        },
        {
          title: MX_FINIQUITO_WORDS.title,
          path: localizedPath("es", payAmountPath(MX_FINIQUITO_SLUG)),
          note: `Mexico's finiquito (any job end) and liquidación (unjustified dismissal) in 2026, in Spanish: pending pay, proportional aguinaldo, vacation (2023 table) and prima vacacional, prima de antigüedad, 3 months' and 20 days a year's indemnity (LFT), and the ISR withheld after the LISR art. 93 exemptions. ${money(FINIQUITO_EXAMPLE.monthly, "MXN")} a month, dismissed after 3.5 years: ${money(mxFiniquito2026(FINIQUITO_EXAMPLE)?.gross ?? 0, "MXN")} gross.`,
        },
        {
          title: MX_AGUINALDO_WORDS.title,
          path: localizedPath("es", payAmountPath(MX_AGUINALDO_SLUG)),
          note: `Mexico's aguinaldo in 2026, in Spanish: 15 days or more, proportional to days worked, the 30 UMA exemption and the ISR withheld (RLISR art. 174). ${money(AGUINALDO_EXAMPLE, "MXN")} a month for the full year is ${money(mxAguinaldo2026({ monthly: AGUINALDO_EXAMPLE }).gross, "MXN")} gross, ${money(mxAguinaldo2026({ monthly: AGUINALDO_EXAMPLE }).net, "MXN")} net.`,
        },
      ]
    : [];
  // India's in-hand salary pages, in English: each page's own answer.
  const india: Link[] = isServed(SALARY_CALCULATOR_PAGE)
    ? [
        {
          title: IN_HAND_HUB_PAGE.title,
          path: IN_HAND_HUB_PAGE.path,
          note: IN_HAND_HUB_PAGE.description,
        },
        ...IN_LPAS.map((lpa) => {
          const meta = lpaMeta(lpa);
          return { title: meta.title, path: lpaPath(lpa), note: meta.answer };
        }),
        // The gratuity, salary hike and leave encashment calculators (src/lean/pages/salary-in-labour.tsx).
        ...IN_LABOUR_KINDS.map((kind) => ({
          title: IN_LABOUR_META[kind].title,
          path: inLabourPath(kind),
          note: IN_LABOUR_META[kind].answer,
        })),
      ]
    : [];
  const examples: Link[] = [
    {
      title: "Resume examples",
      path: RESUME_EXAMPLES_PAGE.path,
      note: RESUME_EXAMPLES_PAGE.description,
    },
    ...ROLE_EXAMPLES.map((example) => {
      const page = examplePage(example);
      return { title: page.title, path: page.path, note: page.description };
    }),
  ];
  const guides: Link[] = [
    { title: "ATS guides", path: ATS_INDEX_PAGE.path, note: ATS_INDEX_PAGE.description },
    ...INDEXED_ATS_GUIDES.map((guide) => {
      const page = atsGuidePage(guide);
      return { title: page.title, path: page.path, note: page.description };
    }),
  ];
  const comparisons: Link[] = [
    { title: "Comparisons", path: COMPARE_INDEX_PAGE.path, note: COMPARE_INDEX_PAGE.description },
    ...COMPETITORS.map((competitor) => {
      const page = comparePage(competitor);
      return { title: page.title, path: page.path, note: page.description };
    }),
  ];
  const blog: Link[] = [
    { title: "Blog", path: BLOG_INDEX_PAGE.path, note: BLOG_INDEX_PAGE.description },
    ...BLOG_ARTICLES.map((article) => {
      const page = blogArticlePage(article);
      return { title: article.title, path: page.path, note: page.description };
    }),
  ];

  const report = englishMessages().hiringReport;
  const data: Link[] = [
    {
      title: report.crumb,
      path: SEO_PATHS.hiringReport,
      note: `${report.meta.descriptionNone} With a CSV of every table.`,
    },
  ];

  return [
    `# ${BRAND.name}`,
    "",
    ...productOverview(),
    "",
    section("Main pages", main, base),
    "",
    section("Free tools (no account)", freeToolLinks(), base),
    "",
    ...(payAmounts.length ? [section("Pay amounts", payAmounts, base), ""] : []),
    ...(brazil.length ? [section("Brazil (Português)", brazil, base), ""] : []),
    ...(spanish.length ? [section("Spain and Mexico (Español)", spanish, base), ""] : []),
    ...(india.length ? [section("In hand salary (India)", india, base), ""] : []),
    section(
      "Otto for Chrome",
      [{ title: "Otto for Chrome", path: BOARD_PATHS.extension, note: extensionNote() }],
      base,
    ),
    "",
    section(
      "Otto Jobs MCP",
      [{ title: "Otto Jobs MCP server", path: hubAnchor("mcp"), note: mcpNote(base) }],
      base,
    ),
    "",
    section("Resume examples", examples, base),
    "",
    section("ATS guides", guides, base),
    "",
    section("Comparisons", comparisons, base),
    "",
    section("Blog", blog, base),
    "",
    ...translated.flatMap((other) => [section(other.title, other.links, base), ""]),
    section("Job market data", data, base),
    "",
    section("Optional", LEGAL_LINKS, base),
    "",
  ].join("\n");
}

export function productOverview(): string[] {
  return [
    `> ${BRAND.name} is a web app for job seekers. Every day Otto finds open jobs that fit the user's resume. On a job post, Otto for Chrome shows the match; on the application form, Fill with Otto fills it in from the resume and Draft with Otto writes answers to its questions. The user always presses Submit. Checking a resume, editing it and PDF downloads are free.`,
    "",
    `Otto is the app's otter mascot and AI helper. ${BRAND.name} is made for job seekers anywhere, works in the browser, and reads resumes written in English best.`,
    "",
    "What it does:",
    "",
    `- Jobs: open jobs from companies' careers pages and public job feeds, read every day and matched to the user's resume, then shown one card at a time, like a dating app: swipe right to save a job, left to pass (Otto asks why; after 3 passes for the same level, place or kind of role in 60 days, he leaves those jobs out). Free shows the ${FREE_JOB_MATCHES} closest matches.`,
    `- Otto for Chrome: a browser extension that shows the match on the job post itself. The badge, the match, the work-rights check and Save are free; Fill with Otto and Draft with Otto come with ${PLANS.pro.name}. Otto never presses Submit.`,
    "- Recruiter view (free): the text hiring software pulls from a resume file, with a plain check and a reason for each problem.",
    `- Line fixes: Otto asks for real numbers and results, then rewrites a weak line, and the user approves every change. Free includes ${PLANS.free.limits.fix} a month.`,
    `- ${TEMPLATE_IDS.length} resume formats, each one column of real text. ${freeFormats} are free, and PDF downloads are free with no cap.`,
    "- Otto Jobs: a free, read-only MCP connector, so Claude, ChatGPT and other assistants can search Otto's open jobs and link to each one on Otto.",
    `- Application tracker: a board of the jobs applied to, with the resume sent and a follow-up date. Free tracks ${applicationLimit("free")}, ${PLANS.pro.name} ${applicationLimit("pro")}.`,
    "- Pro: the apply link on every job, every job match with filters, Fill with Otto and Draft with Otto, tailoring to a job, cover letters, every format, Word downloads.",
    `- Sourced notes on ${ATS_GUIDES.length} hiring systems, such as Greenhouse, Workday and Taleo: how they read files, screen applicants and rank them with AI.`,
    "",
    "What it doesn't do:",
    "",
    "- No black-box score: the free job-match check gives a match score out of 100 and shows every point (skills, title, years, degree, file and place).",
    "- It doesn't invent numbers or experience: Otto uses only facts the user gives him.",
    "- It doesn't charge to download a PDF.",
    "- It doesn't keep uploaded files: it reads the text, then lets the file go. Resumes stay in the browser unless the user signs in to back them up.",
    "- It never sends an application for anyone: the user checks the form and presses Submit. It doesn't promise interviews or that any hiring system will pass a resume.",
  ];
}
