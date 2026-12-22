import { Fragment } from "react";
import { PLANS } from "@/config/plans";
import { fmt } from "@/i18n/format";
import type { Messages } from "@/i18n/messages";
import { getLocalize, isPublished } from "@/i18n/publish";
import { getLocale, getMessages } from "@/i18n/server";
import { appUrl } from "@/lib/env";
import { claudeCodeCommand, LOCAL_TITLE, LOCAL_TOOLS, MCP_LISTINGS } from "@/content/free-tools";
import { HUB_ANCHORS, BOARD_PATHS, OTTO_JOBS_MCP_PATH, SEO_PATHS } from "@/content/paths";
import { absoluteUrl } from "@/lib/seo/urls";
import { cn } from "@/lib/utils";
import { FaqColumns } from "@/components/marketing/faq-list";
import { ToolSection } from "@/components/marketing/section";
import { k } from "@/components/site/kit";
import { AiApps } from "./ai-apps";
import { SiteNav } from "../ui/site-nav";
import { ToolFinder, type ToolGroup } from "./tool-finder";
import type { ToolArt } from "./tool-sets";

// What Otto offers besides the jobs, by what the visitor is trying to do: the tools (the ones one country has alone
// last), Otto Jobs in an AI app, and questions. Each tool's words are in boardTools, said as it works today.

type Words = Messages["boardTools"];
// art: its drawing in public/board/tools. note: said only where it isn't simply free
// with no account. lead: the few shown large at the top, with an example of their result (tool-previews.tsx).
type ToolPlan = {
  id: keyof Words["tools"];
  path: string;
  art: ToolArt;
  note?: keyof Words["note"];
  lead?: true;
};
type GroupPlan = {
  id: keyof Words["group"];
  tools: ToolPlan[];
};

const GROUPS: GroupPlan[] = [
  {
    id: "resume",
    tools: [
      { id: "resumeChecker", path: SEO_PATHS.resumeChecker, art: "resume-checker", lead: true },
      { id: "lineChecker", path: SEO_PATHS.bulletChecker, art: "line-checker" },
      { id: "aiCheck", path: SEO_PATHS.aiResumeCheck, art: "ai-check" },
      { id: "resumeBuilder", path: SEO_PATHS.resumeBuilder, art: "resume-builder", note: "pro" },
      {
        id: "resumeTemplates",
        path: SEO_PATHS.resumeTemplates,
        art: "resume-templates",
        note: "pro",
      },
      { id: "resumeExamples", path: SEO_PATHS.resumeExamples, art: "resume-examples" },
    ],
  },
  {
    id: "job",
    tools: [
      { id: "jobMatch", path: SEO_PATHS.jobMatch, art: "job-match", lead: true },
      { id: "scamCheck", path: SEO_PATHS.scamCheck, art: "scam-check", lead: true },
      { id: "jobPostChecker", path: SEO_PATHS.jobPostChecker, art: "job-post-checker" },
      { id: "whoIsHiring", path: SEO_PATHS.hiringSignals, art: "who-is-hiring" },
    ],
  },
  {
    id: "pay",
    tools: [
      { id: "salaries", path: BOARD_PATHS.salaries, art: "salaries" },
      { id: "salaryCalculator", path: SEO_PATHS.salaryCalculator, art: "salary-calculator" },
    ],
  },
  {
    id: "apply",
    tools: [
      { id: "extension", path: BOARD_PATHS.extension, art: "extension", note: "accountPro" },
      {
        id: "tracker",
        path: SEO_PATHS.applicationTracker,
        art: "application-tracker",
        note: "account",
      },
      { id: "interviewEmails", path: SEO_PATHS.interviewEmail, art: "interview-emails" },
      { id: "aiApps", path: `${SEO_PATHS.freeTools}#${HUB_ANCHORS.mcp}`, art: "ai-apps" },
    ],
  },
  {
    id: "leave",
    tools: [
      { id: "resignationLetter", path: SEO_PATHS.resignationLetter, art: "resignation-letter" },
      { id: "twoWeeksNotice", path: SEO_PATHS.twoWeeksNotice, art: "two-weeks-notice" },
      { id: "noticePeriod", path: SEO_PATHS.noticePeriod, art: "notice-period" },
    ],
  },
];

// The tools this language has, in its own words.
async function groupsIn(t: Words): Promise<ToolGroup[]> {
  const [locale, href] = await Promise.all([getLocale(), getLocalize()]);
  const groups = await Promise.all(
    GROUPS.map(async ({ id, tools }) => ({
      id,
      kind: id,
      ...t.group[id],
      tools: (
        await Promise.all(
          tools.map(async ({ id: tool, path, art, note, lead }) => {
            const [page = path, hash] = path.split("#");
            if (!(await isPublished(locale, page))) return [];
            return [
              {
                id: tool,
                ...t.tools[tool],
                href: hash ? `#${hash}` : href(path),
                art,
                ...(note ? { note: t.note[note] } : {}),
                ...(lead ? { lead: t.lead[tool as keyof Words["lead"]] } : {}),
              },
            ];
          }),
        )
      ).flat(),
    })),
  );
  // The calculators one country has alone (India's, Brazil's, Spain's and Mexico's) are about pay.
  const title = LOCAL_TITLE[locale] ?? "";
  const local = await Promise.all(
    (LOCAL_TOOLS[locale] ?? []).map(async (tool) =>
      (await isPublished(locale, tool.path))
        ? [{ ...tool, id: tool.path, href: href(tool.path), find: title }]
        : [],
    ),
  );
  return [...groups, { id: "local", kind: "pay", title, tools: local.flat() }].filter(
    ({ tools }) => tools.length,
  );
}

export async function ToolsPage() {
  const [t, hub] = await Promise.all([getMessages("boardTools"), getMessages("freeTools")]);
  const server = absoluteUrl(OTTO_JOBS_MCP_PATH, appUrl());
  return (
    <div className="board">
      <SiteNav active="tools" />
      <div className="site-v2">
        <main id="main" className="container-page pb-16 max-sm:pb-12">
          <ToolFinder groups={await groupsIn(t)} words={t} />
          <div className="flex flex-col gap-14 pt-14 max-sm:gap-10 max-sm:pt-10">
            <div id={HUB_ANCHORS.mcp} className="scroll-mt-22">
              <ToolSection id="tools-mcp" title={hub.mcp.title}>
                <p className={cn(k.lead, "-mt-2 mb-5 max-w-[800px]")}>{hub.mcp.intro}</p>
                <AiApps
                  steps={hub.mcp}
                  words={t.ai}
                  server={server}
                  command={claudeCodeCommand(server)}
                >
                  {hub.mcp.never} {hub.mcp.listed}{" "}
                  {MCP_LISTINGS.map(({ name, href }, i) => (
                    <Fragment key={href}>
                      {i ? ", " : ""}
                      <a href={href}>{name}</a>
                    </Fragment>
                  ))}
                  .
                </AiApps>
              </ToolSection>
            </div>
            <ToolSection id="tools-faq" title={hub.faqTitle}>
              <FaqColumns
                items={Object.values(hub.faq).map(({ question, answer }) => ({
                  question,
                  answer: fmt(answer, { pro: PLANS.pro.name }),
                }))}
              />
            </ToolSection>
          </div>
        </main>
      </div>
    </div>
  );
}
