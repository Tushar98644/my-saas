import { Fragment } from "react";
import { PLANS } from "@/config/plans";
import { fmt } from "@/i18n/format";
import type { Messages } from "@/i18n/messages";
import { getLocalize, isPublished } from "@/i18n/publish";
import { getLocale, getMessages } from "@/i18n/server";
import { appUrl } from "@/lib/env";
import {
  claudeCodeCommand,
  LOCAL_FLAGS,
  LOCAL_TITLE,
  LOCAL_TOOLS,
  MCP_LISTINGS,
} from "@/lib/seo-pages/free-tools";
import { HUB_ANCHORS, BOARD_PATHS, OTTO_JOBS_MCP_PATH, SEO_PATHS } from "@/lib/seo-pages/paths";
import { absoluteUrl } from "@/lib/seo/urls";
import { AiApps } from "./ai-apps";
import { Flag } from "./flag";
import { SiteNav } from "./site-nav";
import { type Paint, WidePanel, ToolFinder } from "./tool-finder";
import type { ToolArt } from "./tool-sets";
import { H2, Questions } from "./ui";

// What Otto offers besides the jobs, by what the visitor is trying to do: the tools, then the ones one country has
// alone, Otto Jobs in an AI app, and questions. Each tool's words are in boardTools, said as it works today.

type Words = Messages["boardTools"];
// art: its drawing in public/board/tools (scripts/drawings/tool-icons.mjs). note: said only where it isn't simply free
// with no account. lead: the few shown large at the top, on this paint, with an example of their result.
type ToolPlan = {
  id: keyof Words["tools"];
  path: string;
  art: ToolArt;
  note?: keyof Words["note"];
  lead?: Paint;
};
type GroupPlan = {
  id: keyof Words["group"];
  paint: Paint;
  side: "left" | "right";
  tools: ToolPlan[];
};

const GROUPS: GroupPlan[] = [
  {
    id: "resume",
    paint: "blue",
    side: "left",
    tools: [
      { id: "resumeChecker", path: SEO_PATHS.resumeChecker, art: "resume-checker", lead: "blue" },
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
    paint: "iris",
    side: "right",
    tools: [
      { id: "jobMatch", path: SEO_PATHS.jobMatch, art: "job-match", lead: "iris" },
      { id: "scamCheck", path: SEO_PATHS.scamCheck, art: "scam-check", lead: "coral" },
      { id: "jobPostChecker", path: SEO_PATHS.jobPostChecker, art: "job-post-checker" },
      { id: "whoIsHiring", path: SEO_PATHS.hiringSignals, art: "who-is-hiring" },
    ],
  },
  {
    id: "pay",
    paint: "sky",
    side: "right",
    tools: [
      { id: "salaries", path: BOARD_PATHS.salaries, art: "salaries" },
      { id: "salaryCalculator", path: SEO_PATHS.salaryCalculator, art: "salary-calculator" },
    ],
  },
  {
    id: "apply",
    paint: "pink",
    side: "left",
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
    paint: "coral",
    side: "right",
    tools: [
      { id: "resignationLetter", path: SEO_PATHS.resignationLetter, art: "resignation-letter" },
      { id: "twoWeeksNotice", path: SEO_PATHS.twoWeeksNotice, art: "two-weeks-notice" },
      { id: "noticePeriod", path: SEO_PATHS.noticePeriod, art: "notice-period" },
    ],
  },
];

// The tools this language has, in its own words.
async function groupsIn(t: Words) {
  const [locale, href] = await Promise.all([getLocale(), getLocalize()]);
  const groups = await Promise.all(
    GROUPS.map(async ({ id, paint, side, tools }) => ({
      id,
      paint,
      side,
      ...t.group[id],
      tools: (
        await Promise.all(
          tools.map(async ({ id: tool, path, art, note, lead }) => {
            const [page = path, hash] = path.split("#");
            if (!(await isPublished(locale, page))) return [];
            const more = lead && tool in t.lead ? t.lead[tool as keyof Words["lead"]] : undefined;
            return [
              {
                id: tool,
                ...t.tools[tool],
                href: hash ? `#${hash}` : href(path),
                art,
                ...(note ? { note: t.note[note] } : {}),
                ...(lead && more ? { lead: { ...more, paint: lead } } : {}),
              },
            ];
          }),
        )
      ).flat(),
    })),
  );
  return groups.filter(({ tools }) => tools.length);
}

// The calculators one country has alone (India's, Brazil's, Spain's and Mexico's), as plain lines.
async function localTools() {
  const [locale, href] = await Promise.all([getLocale(), getLocalize()]);
  const shown = await Promise.all(
    (LOCAL_TOOLS[locale] ?? []).map(async (tool) =>
      (await isPublished(locale, tool.path)) ? [tool] : [],
    ),
  );
  return {
    title: LOCAL_TITLE[locale],
    flags: LOCAL_FLAGS[locale] ?? [],
    tools: shown.flat(),
    href,
  };
}

function LocalTools({ title, flags, tools, href }: Awaited<ReturnType<typeof localTools>>) {
  if (!tools.length) return null;
  return (
    <WidePanel
      id="local"
      paint="sky"
      title={
        <span className="flex items-center gap-2.5">
          {title}
          {flags.map((code) => (
            <Flag
              key={code}
              code={code}
              className="size-5.5 flex-none rounded-full shadow-[0_0_0_1px_rgb(20_24_50/0.12)] [&+&]:-ml-1"
            />
          ))}
        </span>
      }
      tools={tools.map(({ path, ...tool }) => ({ ...tool, href: href(path) }))}
    />
  );
}

export async function ToolsPage() {
  const [t, hub] = await Promise.all([getMessages("boardTools"), getMessages("freeTools")]);
  const [groups, local] = await Promise.all([groupsIn(t), localTools()]);
  const server = absoluteUrl(OTTO_JOBS_MCP_PATH, appUrl());
  return (
    <div className="board">
      <SiteNav active="tools" />
      <main id="main" className="mx-auto max-w-310 px-10 max-sm:px-4 max-sm:py-0">
        <ToolFinder groups={groups} words={t} />
        <div
          className={
            'pb-2 after:clear-both after:block [&_[data-paint="blue"]]:[--deep:var(--color-pen-700)] [&_[data-paint="blue"]]:[--paint:var(--color-pen-600)] [&_[data-paint="blue"]]:[--soft:var(--color-wash)] [&_[data-paint="coral"]]:[--deep:var(--color-paint-coral-ink)] [&_[data-paint="coral"]]:[--paint:var(--color-paint-coral)] [&_[data-paint="coral"]]:[--soft:var(--color-paint-coral-soft)] [&_[data-paint="iris"]]:[--deep:var(--color-paint-iris-ink)] [&_[data-paint="iris"]]:[--paint:var(--color-paint-iris)] [&_[data-paint="iris"]]:[--soft:var(--color-paint-iris-soft)] [&_[data-paint="pink"]]:[--deep:var(--color-paint-pink-ink)] [&_[data-paint="pink"]]:[--paint:var(--color-paint-pink)] [&_[data-paint="pink"]]:[--soft:var(--color-paint-pink-soft)] [&_[data-paint="sky"]]:[--deep:var(--color-paint-sky-ink)] [&_[data-paint="sky"]]:[--paint:var(--color-paint-sky)] [&_[data-paint="sky"]]:[--soft:var(--color-paint-sky-soft)]'
          }
        >
          <LocalTools {...local} />
          <AiApps
            id={HUB_ANCHORS.mcp}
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
        </div>
        <section className="mt-11 scroll-mt-17.5 border-t border-neutral-200 pt-9 pb-24 max-sm:pb-16">
          <h2 className={H2}>{hub.faqTitle}</h2>
          <Questions
            items={Object.entries(hub.faq).map(([key, { question, answer }]) => ({
              key,
              q: question,
              a: fmt(answer, { pro: PLANS.pro.name }),
            }))}
          />
        </section>
      </main>
    </div>
  );
}
