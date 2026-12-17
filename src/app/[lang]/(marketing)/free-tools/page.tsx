import type { Metadata } from "next";
import { Fragment, type ReactNode } from "react";
import { IntentLink } from "@/components/site/intent-link";
import { JsonLd } from "@/components/site/json-ld";
import { ROUTES } from "@/components/site/routes";
import { siteButton } from "@/components/site-v2/button";
import { Icon } from "@/components/site-v2/icons";
import k from "@/components/site-v2/kit.module.css";
import { BRAND } from "@/config/brand";
import { FREE_TEMPLATES, PLANS } from "@/config/plans";
import { fmt } from "@/i18n/format";
import type { Messages } from "@/i18n/messages";
import type { Localize } from "@/i18n/pages";
import { getLocalize, isPublished, localizedMetadata, requirePublished } from "@/i18n/publish";
import { getFormat, getLocale, getMessages } from "@/i18n/server";
import { appUrl } from "@/lib/env";
import { CHROME_STORE_URL } from "@/lib/extension/store";
import { TEMPLATE_IDS } from "@/lib/resume/schema";
import { browserExtensionJsonLd } from "@/lib/seo/json-ld";
import { absoluteUrl } from "@/lib/seo/urls";
import {
  HUB_ANCHORS,
  type HubTool,
  LOCAL_TOOLS,
  type LocalTool,
  claudeCodeCommand,
  servedHubTools,
} from "@/lib/seo-pages/free-tools";
import { examplesIn } from "@/lib/seo-pages/locales/examples";
import { FREE_TOOLS_PAGE, freeToolsCopy } from "@/lib/seo-pages/pages";
import { OTTO_JOBS_MCP_PATH, SEO_PATHS } from "@/lib/seo-pages/paths";
import { cn } from "@/lib/utils";
import { displayItalic } from "../_components/display-italic";
import { freeFormats } from "../_components/product-copy";
import {
  FRAME_CELLS,
  FaqSection,
  FrameGap,
  FramedCells,
  FramedSection,
  Frames,
} from "../_components/section";
import { Breadcrumbs, CELLS_BLEED, H2_CLASSES, PageIntro } from "../ats/_components/guide-parts";
import { blogArticlesIn } from "@/lib/seo-pages/blog";
import { LatestArticles } from "../blog/_components/blog-parts";
import { freeToolsFaq } from "./faq";

const PATH = FREE_TOOLS_PAGE.path;

type FreeToolsMessages = Messages["freeTools"];

const LEAD_CLASSES = cn(k.lead, "mt-5 max-w-prose");
const CODE_CLASSES = cn(
  k.mono,
  "block min-w-0 overflow-x-auto rounded-xl bg-surface px-4 py-3 text-[13px]/6 whitespace-pre text-ink shadow-(--sh-1) ring-1 ring-(--line)",
);

export async function generateMetadata(): Promise<Metadata> {
  const t = await getMessages("freeTools");
  const { description } = freeToolsCopy(t);
  return localizedMetadata({ title: t.meta.title, description, path: PATH });
}

export default async function FreeToolsPage() {
  await requirePublished(PATH);
  const t = await getMessages("freeTools");
  const product = await getMessages("product");
  const locale = await getLocale();
  const format = await getFormat();
  const href = await getLocalize();
  const examples = await examplesIn(locale);
  const base = appUrl();
  const tools = servedHubTools();
  const values = {
    pro: PLANS.pro.name,
    max: PLANS.max.name,
    brand: BRAND.name,
    freeFormats: freeFormats(format),
    proCount: format.number(TEMPLATE_IDS.length - FREE_TEMPLATES.length),
    count: format.number(examples.length),
  };
  const text = (template: string) => fmt(template, values);
  const faq = freeToolsFaq(t.faq);
  // Only where the blog is published (a language with translated articles), so no page links to a 404.
  const blog = (await isPublished(locale, SEO_PATHS.blog)) ? await getMessages("blog") : null;
  const articles = blog ? await blogArticlesIn(locale) : [];
  const seekers = tools.filter((tool) => tool.audience === "seekers");
  // This language's own tools (Brazil's salário líquido calculator), where it publishes them.
  const local: LocalTool[] = [];
  for (const tool of LOCAL_TOOLS[locale] ?? []) {
    if (await isPublished(locale, tool.path)) local.push(tool);
  }
  const hiring = tools.filter((tool) => tool.audience === "hiring");
  return (
    <>
      {CHROME_STORE_URL ? (
        <JsonLd
          data={browserExtensionJsonLd(
            {
              name: t.chrome.title,
              description: text(t.chrome.summary),
              installUrl: CHROME_STORE_URL,
              path: href(PATH),
            },
            base,
            locale,
          )}
        />
      ) : null}
      <div className="container-page pt-8 pb-16 sm:pt-12 sm:pb-20">
        <Breadcrumbs
          language={locale}
          label={product.common.breadcrumb}
          crumbs={[
            { name: product.common.home, path: href(ROUTES.home) },
            { name: t.crumb, path: href(PATH) },
          ]}
        />
        <PageIntro
          eyebrow={t.eyebrow}
          title={
            <>
              {t.title} <em className={displayItalic.className}>{t.titleEm}</em>
            </>
          }
        >
          <p>{freeToolsCopy(t).intro}</p>
        </PageIntro>
      </div>

      <Frames className="pb-24 sm:pb-32">
        <FrameGap top />
        <FramedCells id="seekers-title" title={t.seekersTitle} titleClassName={H2_CLASSES}>
          <ToolCards tools={seekers} local={local} t={t} text={text} href={href} />
        </FramedCells>
        {hiring.length > 0 ? (
          <>
            <FrameGap />
            <FramedCells id="hiring-title" title={t.hiringTitle} titleClassName={H2_CLASSES}>
              <ToolCards tools={hiring} t={t} text={text} href={href} />
            </FramedCells>
          </>
        ) : null}
        <FrameGap />
        <FramedSection id={HUB_ANCHORS.chrome} labelledBy="chrome-title">
          <h2 id="chrome-title" className={H2_CLASSES}>
            {t.chrome.title}
          </h2>
          <p className={LEAD_CLASSES}>{t.chrome.intro}</p>
          <ul role="list" className={cn(k.rows, "mt-8 max-w-2xl")}>
            {[t.chrome.free, t.chrome.pro, t.chrome.submit, t.chrome.account].map((line) => (
              <li key={line} className="py-4 text-[15px]/6 text-pretty text-ink">
                {text(line)}
              </li>
            ))}
          </ul>
          {CHROME_STORE_URL ? (
            <a
              href={CHROME_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={siteButton({ size: "lg", className: "mt-10 self-start max-sm:w-full" })}
            >
              {t.chrome.cta}
              <Icon name="arrowUpRight" />
              <span className="sr-only">{` ${t.chrome.newTab}`}</span>
            </a>
          ) : (
            <p className="mt-8 text-sm/6 text-subtle">{t.chrome.soon}</p>
          )}
        </FramedSection>
        <FrameGap />
        <McpSection t={t.mcp} serverUrl={absoluteUrl(OTTO_JOBS_MCP_PATH, base)} />
        <FrameGap />
        {blog ? (
          <>
            <FramedSection id="blog" labelledBy="blog-title">
              <h2 id="blog-title" className={H2_CLASSES}>
                {blog.freeTools.title}
              </h2>
              <p className={LEAD_CLASSES}>{text(blog.freeTools.text)}</p>
              <LatestArticles t={blog} format={format} articles={articles} href={href} />
            </FramedSection>
            <FrameGap />
          </>
        ) : null}
        <FaqSection
          id="free-tools-faq-title"
          title={t.faqTitle}
          items={faq}
          titleClassName={H2_CLASSES}
        />
        <FrameGap />
      </Frames>
    </>
  );
}

function ToolCards({
  tools,
  local = [],
  t,
  text,
  href,
}: {
  tools: readonly HubTool[];
  local?: readonly LocalTool[];
  t: FreeToolsMessages;
  text: (template: string) => string;
  href: Localize;
}) {
  return (
    <ul role="list" className={cn(k.cells, FRAME_CELLS, "sm:grid-cols-2 lg:grid-cols-3")}>
      {tools.map((tool) => (
        <li key={tool.id}>
          <IntentLink href={href(tool.page.path)} className={cn(k.cp, k.cl, "group")}>
            <span className="flex items-start justify-between gap-3">
              <span className={k.ct}>{t.tools[tool.id].name}</span>
              <Icon
                name="arrow"
                className="mt-1 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
              />
            </span>
            <span className={k.cbd}>{text(t.tools[tool.id].text)}</span>
            {tool.pro ? (
              <span className={cn(k.note, "mt-auto pt-4")}>{text(t.comesWith)}</span>
            ) : null}
          </IntentLink>
        </li>
      ))}
      {local.map((tool) => (
        <li key={tool.path}>
          <IntentLink href={href(tool.path)} className={cn(k.cp, k.cl, "group")}>
            <span className="flex items-start justify-between gap-3">
              <span className={k.ct}>{tool.name}</span>
              <Icon
                name="arrow"
                className="mt-1 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
              />
            </span>
            <span className={k.cbd}>{tool.text}</span>
          </IntentLink>
        </li>
      ))}
    </ul>
  );
}

// Public directories that list Otto Jobs; names stay as written.
const MCP_LISTINGS = [
  {
    name: "MCP Registry",
    href: "https://registry.modelcontextprotocol.io/v0/servers?search=com.ottosensei/jobs",
  },
  { name: "Glama", href: "https://glama.ai/mcp/connectors/com.ottosensei/jobs" },
] as const;

// docs/mcp.md's steps for each client; the client names stay as written.
function McpSection({ t, serverUrl }: { t: FreeToolsMessages["mcp"]; serverUrl: string }) {
  return (
    <FramedSection id={HUB_ANCHORS.mcp} labelledBy="mcp-title">
      <h2 id="mcp-title" className={H2_CLASSES}>
        {t.title}
      </h2>
      <p className={LEAD_CLASSES}>{t.intro}</p>
      <div className="mt-8 flex max-w-prose min-w-0 flex-col gap-2">
        <p className={k.label}>{t.url}</p>
        <code className={CODE_CLASSES}>{serverUrl}</code>
      </div>
      <div className={cn(k.cells, CELLS_BLEED, "mt-10 lg:grid-cols-2")}>
        <ClientSteps
          name="Claude"
          steps={[t.claude.one, t.claude.two, t.claude.three]}
          note={t.claude.team}
        >
          <p className="mt-4 text-sm/6 text-muted">{t.claudeCode}</p>
          <code className={cn(CODE_CLASSES, "mt-2")}>{claudeCodeCommand(serverUrl)}</code>
        </ClientSteps>
        <ClientSteps
          name="ChatGPT"
          steps={[t.chatgpt.one, t.chatgpt.two, t.chatgpt.three]}
          note={t.chatgpt.plans}
        />
      </div>
      <p className="mt-6 max-w-prose text-sm/6 text-pretty text-subtle">{t.never}</p>
      <p className="mt-2 max-w-prose text-sm/6 text-subtle">
        {t.listed}{" "}
        {MCP_LISTINGS.map((listing, index) => (
          <Fragment key={listing.href}>
            {index > 0 && " · "}
            <a href={listing.href} className="underline underline-offset-2 hover:text-ink">
              {listing.name}
            </a>
          </Fragment>
        ))}
      </p>
    </FramedSection>
  );
}

function ClientSteps({
  name,
  steps,
  note,
  children,
}: {
  name: string;
  steps: readonly string[];
  note: string;
  children?: ReactNode;
}) {
  return (
    <div>
      <div className={cn(k.cp, "min-w-0")}>
        <h3 className={k.h3}>{name}</h3>
        <ol className="mt-4 flex list-decimal flex-col gap-2 pl-5 text-[15px]/7 text-pretty text-muted marker:text-subtle">
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="mt-4 text-sm/6 text-subtle">{note}</p>
        {children}
      </div>
    </div>
  );
}
