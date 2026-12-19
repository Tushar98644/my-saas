import { Fragment } from "react";
import { PLANS } from "@/config/plans";
import { fmt } from "@/i18n/format";
import type { Messages } from "@/i18n/messages";
import { getLocalize, isPublished } from "@/i18n/publish";
import { getLocale, getMessages } from "@/i18n/server";
import { appUrl } from "@/lib/env";
import {
  claudeCodeCommand,
  HUB_ANCHORS,
  LOCAL_TITLE,
  LOCAL_TOOLS,
  MCP_LISTINGS,
} from "@/lib/seo-pages/free-tools";
import { BOARD_PATHS, OTTO_JOBS_MCP_PATH, SEO_PATHS } from "@/lib/seo-pages/paths";
import { absoluteUrl } from "@/lib/seo/urls";
import { cn } from "@/lib/utils";
import board from "./board.module.css";
import g from "./pages.module.css";
import { SiteNav } from "./site-nav";
import { type Paint, ToolFinder } from "./tool-finder";
import s from "./tools-page.module.css";

// What Otto offers besides the jobs, by what the visitor is trying to do: the tools, then the ones one country has
// alone, Otto Jobs in an AI app, and questions. Each tool's words are in boardTools, said as it works today.

type Words = Messages["boardTools"];
// art: its drawing in public/board/tools (scripts/drawings/tool-icons.mjs). note: said only where it isn't simply free
// with no account. lead: the few shown large at the top, on this paint, with an example of their result.
type ToolPlan = {
  id: keyof Words["tools"];
  path: string;
  art: string;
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
    paint: "yellow",
    side: "right",
    tools: [
      { id: "jobMatch", path: SEO_PATHS.jobMatch, art: "job-match", lead: "yellow" },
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
  return { title: LOCAL_TITLE[locale], tools: shown.flat(), href };
}

function LocalTools({ title, tools, href }: Awaited<ReturnType<typeof localTools>>) {
  if (!tools.length) return null;
  return (
    <section className={cn(s.group, s.wide)} data-paint="blue" aria-labelledby="tools-local">
      <h2 id="tools-local">{title}</h2>
      <ul className={cn(s.rows, s.plain)}>
        {tools.map(({ name, text, path }) => (
          <li key={path}>
            <a href={href(path)}>
              <span>
                <b>{name}</b>
                <span>{text}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Steps({ name, steps, note }: { name: string; steps: readonly string[]; note: string }) {
  return (
    <div>
      <h3>{name}</h3>
      <ol>
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <p>{note}</p>
    </div>
  );
}

// docs/mcp.md's steps for each app; the apps' names stay as written.
function InAiApps({ t, server }: { t: Messages["freeTools"]["mcp"]; server: string }) {
  return (
    <section id={HUB_ANCHORS.mcp} className={s.ai} aria-labelledby="tools-mcp">
      <h2 id="tools-mcp" className={g.h2}>
        {t.title}
      </h2>
      <p>{t.intro}</p>
      <p className={s.code}>
        {t.url} <code>{server}</code>
      </p>
      <div className={s.apps}>
        <Steps
          name="Claude"
          steps={[t.claude.one, t.claude.two, t.claude.three]}
          note={t.claude.team}
        />
        <Steps
          name="ChatGPT"
          steps={[t.chatgpt.one, t.chatgpt.two, t.chatgpt.three]}
          note={t.chatgpt.plans}
        />
      </div>
      <p className={s.code}>
        {t.claudeCode} <code>{claudeCodeCommand(server)}</code>
      </p>
      <p className={g.foot}>
        {t.never} {t.listed}{" "}
        {MCP_LISTINGS.map(({ name, href }, i) => (
          <Fragment key={href}>
            {i ? ", " : ""}
            <a href={href}>{name}</a>
          </Fragment>
        ))}
        .
      </p>
    </section>
  );
}

export async function ToolsPage() {
  const [t, hub] = await Promise.all([getMessages("boardTools"), getMessages("freeTools")]);
  const [groups, local] = await Promise.all([groupsIn(t), localTools()]);
  return (
    <div className={board.root}>
      <SiteNav active="tools" />
      <main id="main" className={board.wrap}>
        <ToolFinder groups={groups} words={t} />
        <LocalTools {...local} />
        <InAiApps t={hub.mcp} server={absoluteUrl(OTTO_JOBS_MCP_PATH, appUrl())} />
        <section className={s.ask}>
          <h2 className={g.h2}>{hub.faqTitle}</h2>
          <div className={cn(board.faq, g.faq)}>
            {Object.entries(hub.faq).map(([key, { question, answer }]) => (
              <details key={key}>
                <summary>{question}</summary>
                <p>{fmt(answer, { pro: PLANS.pro.name })}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
