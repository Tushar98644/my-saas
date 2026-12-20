import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { payAmountPath } from "@/lib/pay/amounts";
import { BR_NET_SLUG, BR_NET_WORDS } from "@/lib/pay/br-net-words";
import { LABOR_KINDS, type LaborKind } from "@/lib/pay/br-labor-form";
import { BR_LABOR_SLUG, BR_LABOR_WORDS } from "@/lib/pay/br-labor-words";
import { ES_NET_SLUG, ES_NET_WORDS } from "@/lib/pay/es-net-words";
import {
  MX_AGUINALDO_SLUG,
  MX_AGUINALDO_WORDS,
  MX_FINIQUITO_SLUG,
  MX_FINIQUITO_WORDS,
} from "@/lib/pay/mx-labor-words";
import { MX_NET_SLUG, MX_NET_WORDS } from "@/lib/pay/mx-net-words";
import { IN_HAND_HUB_PATH, IN_HAND_LINK, IN_LABOUR_META, inLabourPath } from "@/lib/pay/in-copy";
import {
  AI_RESUME_CHECK_PAGE,
  BULLET_CHECKER_PAGE,
  HIRING_SIGNALS_PAGE,
  INTERVIEW_EMAIL_PAGE,
  JOB_MATCH_PAGE,
  JOB_POST_CHECKER_PAGE,
  NOTICE_PERIOD_PAGE,
  RESUME_CHECKER_PAGE,
  RESUME_EXAMPLES_PAGE,
  RESIGNATION_LETTER_PAGE,
  RESUME_TEMPLATES_PAGE,
  SALARY_CALCULATOR_PAGE,
  SCAM_CHECK_PAGE,
  TWO_WEEKS_NOTICE_PAGE,
  type SeoPage,
  isServed,
} from "./pages";
import { SEO_PATHS } from "./paths";

export type HubToolId = keyof Messages["freeTools"]["tools"];

export type HubTool = {
  id: HubToolId;
  page: SeoPage;
  audience: "seekers" | "hiring";
  // Comes with Pro: the hub labels it, and the no-account lists leave it out.
  pro: boolean;
};

// The tools /free-tools lists, in its order.
export const HUB_TOOLS: readonly HubTool[] = [
  { id: "resumeChecker", page: RESUME_CHECKER_PAGE, audience: "seekers", pro: false },
  { id: "bulletChecker", page: BULLET_CHECKER_PAGE, audience: "seekers", pro: false },
  { id: "aiResumeCheck", page: AI_RESUME_CHECK_PAGE, audience: "seekers", pro: false },
  { id: "jobMatch", page: JOB_MATCH_PAGE, audience: "seekers", pro: false },
  { id: "resumeTemplates", page: RESUME_TEMPLATES_PAGE, audience: "seekers", pro: false },
  { id: "resumeExamples", page: RESUME_EXAMPLES_PAGE, audience: "seekers", pro: false },
  { id: "salaryCalculator", page: SALARY_CALCULATOR_PAGE, audience: "seekers", pro: false },
  { id: "resignationLetter", page: RESIGNATION_LETTER_PAGE, audience: "seekers", pro: false },
  { id: "twoWeeksNotice", page: TWO_WEEKS_NOTICE_PAGE, audience: "seekers", pro: false },
  { id: "noticePeriod", page: NOTICE_PERIOD_PAGE, audience: "seekers", pro: false },
  { id: "interviewEmail", page: INTERVIEW_EMAIL_PAGE, audience: "seekers", pro: false },
  { id: "scamCheck", page: SCAM_CHECK_PAGE, audience: "seekers", pro: false },
  { id: "jobPostChecker", page: JOB_POST_CHECKER_PAGE, audience: "hiring", pro: false },
  { id: "hiringSignals", page: HIRING_SIGNALS_PAGE, audience: "hiring", pro: false },
];

// Tools one language has alone, in that language's own words, listed after the shared ones: Brazil's, Spain's and
// Mexico's in their language with no English page, and India's in English with no other language's page.
// art: its drawing in public/board/tools (scripts/drawings/tool-icons.mjs).
export type LocalTool = { name: string; text: string; path: string; art: string };

const LABOR_ART: Record<LaborKind, string> = {
  rescisao: "resignation-letter",
  ferias: "holiday-pay",
  "hora-extra": "overtime-pay",
  fgts: "savings-pay",
  "decimo-terceiro": "bonus-pay",
};

export const LOCAL_TOOLS: Partial<Record<Locale, readonly LocalTool[]>> = {
  en: [
    {
      name: IN_HAND_LINK,
      text: "Your monthly take home pay from your CTC, after EPF, professional tax and income tax, FY 2026-27.",
      path: IN_HAND_HUB_PATH,
      art: "in-hand-salary",
    },
    {
      name: IN_LABOUR_META.gratuity.link,
      text: "Gratuity on leaving a job in India: basic + DA ÷ 26 × 15 × years, the legal cap and the tax-free part.",
      path: inLabourPath("gratuity"),
      art: "bonus-pay",
    },
    {
      name: IN_LABOUR_META.hike.link,
      text: "Your new CTC and in hand pay after a raise, or the hike % from your old and new CTC.",
      path: inLabourPath("hike"),
      art: "pay-raise",
    },
    {
      name: IN_LABOUR_META.leave.link,
      text: "Cash for unused earned leave in India: basic + DA ÷ 30 × days, and the tax-free part on leaving.",
      path: inLabourPath("leave"),
      art: "leave-pay",
    },
  ],
  "pt-BR": [
    {
      name: BR_NET_WORDS.link,
      text: BR_NET_WORDS.linkText,
      path: payAmountPath(BR_NET_SLUG),
      art: "net-pay",
    },
    ...LABOR_KINDS.map((kind) => ({
      name: BR_LABOR_WORDS[kind].link,
      text: BR_LABOR_WORDS[kind].linkText,
      path: payAmountPath(BR_LABOR_SLUG[kind]),
      art: LABOR_ART[kind],
    })),
  ],
  es: [
    {
      name: ES_NET_WORDS.link,
      text: ES_NET_WORDS.linkText,
      path: payAmountPath(ES_NET_SLUG),
      art: "net-pay",
    },
    {
      name: MX_NET_WORDS.link,
      text: MX_NET_WORDS.linkText,
      path: payAmountPath(MX_NET_SLUG),
      art: "net-pay",
    },
    {
      name: MX_FINIQUITO_WORDS.link,
      text: MX_FINIQUITO_WORDS.linkText,
      path: payAmountPath(MX_FINIQUITO_SLUG),
      art: "resignation-letter",
    },
    {
      name: MX_AGUINALDO_WORDS.link,
      text: MX_AGUINALDO_WORDS.linkText,
      path: payAmountPath(MX_AGUINALDO_SLUG),
      art: "bonus-pay",
    },
  ],
};

// What those tools are about, over their list.
export const LOCAL_TITLE: Partial<Record<Locale, string>> = {
  en: "Pay in India",
  "pt-BR": "Salário e rescisão no Brasil",
  es: "Sueldos en España y México",
};

// The countries they are for, as flags beside that title.
export const LOCAL_FLAGS: Partial<Record<Locale, readonly string[]>> = {
  en: ["IN"],
  "pt-BR": ["BR"],
  es: ["ES", "MX"],
};

// Public directories that list Otto Jobs; names stay as written.
export const MCP_LISTINGS = [
  {
    name: "MCP Registry",
    href: "https://registry.modelcontextprotocol.io/v0/servers?search=com.ottosensei/jobs",
  },
  { name: "Glama", href: "https://glama.ai/mcp/connectors/com.ottosensei/jobs" },
] as const;

export function servedHubTools(served: (page: SeoPage) => boolean = isServed): HubTool[] {
  return HUB_TOOLS.filter((tool) => served(tool.page));
}

// The tools that need no account and no plan.
export function noAccountTools(served?: (page: SeoPage) => boolean): HubTool[] {
  return servedHubTools(served).filter((tool) => !tool.pro);
}

// The hub's sections that llms.txt and other pages link to.
export const HUB_ANCHORS = { mcp: "mcp" } as const;

export function hubAnchor(anchor: keyof typeof HUB_ANCHORS): string {
  return `${SEO_PATHS.freeTools}#${HUB_ANCHORS[anchor]}`;
}

// How docs/mcp.md adds Otto Jobs to Claude Code.
export function claudeCodeCommand(serverUrl: string): string {
  return `claude mcp add --transport http otto-jobs ${serverUrl}`;
}
