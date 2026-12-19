import type { Metadata } from "next";
import { loginHref } from "@/components/account/next-path";
import {
  BulletCheckerTool,
  type LinkedPair,
} from "@/components/bullet-checker/bullet-checker-tool";
import { examplePairs, type ExamplePairs } from "@/components/bullet-checker/example-pairs";
import { JsonLd } from "@/components/site/json-ld";
import { ROUTES } from "@/components/site/routes";
import { toolFrame } from "@/components/site-v2/tool-frame";
import { BRAND } from "@/config/brand";
import { fmt } from "@/i18n/format";
import type { Localize } from "@/i18n/pages";
import { getLocalize, localizedMetadata, requirePublished } from "@/i18n/publish";
import { getFormat, getLocale, getMessages } from "@/i18n/server";
import { appUrl } from "@/lib/env";
import { contentLangOf } from "@/lib/i18n/languages";
import { PASTED_LINES_MAX } from "@/lib/lint/pasted";
import type { LintIssueId } from "@/lib/lint/types";
import { freeToolJsonLd } from "@/lib/seo/json-ld";
import type { RoleExample } from "@/lib/seo-pages/examples";
import { examplesIn } from "@/lib/seo-pages/locales/examples";
import { examplePath } from "@/lib/seo-pages/paths";
import { BULLET_CHECKER_PAGE } from "@/lib/seo-pages/tools/bullet-checker";
import {
  ClosingCta,
  FaqSection,
  FrameGap,
  Frames,
  ToolHero,
  ToolStage,
} from "../_components/section";
import { bulletCheckerFaq } from "./faq";

const PATH = BULLET_CHECKER_PAGE.path;

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getMessages("bulletChecker");
  const format = await getFormat();
  const description = fmt(meta.description, { max: format.number(PASTED_LINES_MAX) });
  return localizedMetadata({ title: meta.title, description, path: PATH });
}

// The first example's weak lines and one of its strong ones, so the sample shows flags and a clean line.
function sampleLines(examples: readonly RoleExample[]): string[] {
  const lines = examples[0]?.lines ?? [];
  const strong = lines[0]?.strong;
  return [...lines.map((line) => line.weak), ...(strong ? [strong] : [])];
}

function linkedPairs(
  pairs: ExamplePairs,
  href: Localize,
): Partial<Record<LintIssueId, LinkedPair>> {
  return Object.fromEntries(
    Object.entries(pairs).map(([id, { slug, ...pair }]) => [
      id,
      { ...pair, href: href(examplePath(slug)) },
    ]),
  );
}

export default async function BulletCheckerPage() {
  await requirePublished(PATH);
  const t = await getMessages("bulletChecker");
  const lint = await getMessages("lint");
  const { chips } = await getMessages("studioEditor");
  const locale = await getLocale();
  const format = await getFormat();
  const href = await getLocalize();
  const examples = await examplesIn(locale);
  const faq = bulletCheckerFaq(t.faq, format, href);
  const why = Object.fromEntries(
    Object.entries(lint.help).map(([id, help]) => [id, help.why]),
  ) as Record<LintIssueId, string>;
  const app = {
    name: fmt(t.toolName, { brand: BRAND.name }),
    path: href(PATH),
    description: t.intro,
  };
  const frame = await toolFrame(locale, "bulletChecker");
  return (
    <>
      <JsonLd data={freeToolJsonLd(app, appUrl(), locale)} />
      <ToolHero frame={frame} eyebrow={t.eyebrow} title={t.title} titleEm={t.titleEm}>
        {t.intro}
      </ToolHero>
      <Frames>
        <ToolStage>
          <BulletCheckerTool
            t={t.tool}
            lint={{ quote: lint.quote, issues: lint.issues }}
            why={why}
            labels={chips}
            locale={locale}
            pairs={linkedPairs(examplePairs(examples, contentLangOf(locale) ?? "en"), href)}
            sample={sampleLines(examples)}
            fixHref={href(loginHref(ROUTES.studio))}
          />
        </ToolStage>
        <FrameGap />
        <FaqSection id="bullet-checker-faq-title" title={t.faqTitle} items={faq} />
        <FrameGap />
      </Frames>
      {/* The check above is this page's main action, so the jobs link here is a second one. */}
      <ClosingCta
        frame={frame}
        titleId="bullet-checker-end-title"
        title={t.closing.title}
        pose="read"
        art={t.closing.otto}
        href={ROUTES.dashboardJobs}
        action={t.closing.cta}
        note={t.closing.note}
        variant="ghost"
      />
    </>
  );
}
