import type { Metadata } from "next";
import { faqItems } from "@/components/marketing/product-copy";
import { toolPage } from "@/components/marketing/tool-page";
import { TextLink } from "@/components/site/text-link";
import { PLANS } from "@/config/plans";
import en from "@/data/texts/en/bullet-checker.json";
import { loginHref } from "@/features/account/components/sign-in/next-path";
import { BulletCheckerTool } from "@/features/tools/components/bullet-checker/bullet-checker-tool";
import { examplePairs } from "@/features/tools/components/bullet-checker/example-pairs";
import { lineRows, type RowWords } from "@/features/tools/components/bullet-checker/line-rows";
import { ROUTES } from "@/components/site/routes";
import { fmt } from "@/i18n/format";
import { getLocalize, localizedMetadata, requirePublished } from "@/i18n/publish";
import { getFormat, getLocale, getMessages } from "@/i18n/server";
import { contentLangOf } from "@/i18n/languages";
import { lintLines } from "@/features/resume/lib/lint/bullets";
import { PASTED_LINES_MAX } from "@/features/resume/lib/lint/pasted";
import type { LintIssueId } from "@/features/resume/lib/lint/types";
import type { RoleExample } from "@/content/examples";
import { examplesIn } from "@/content/locales/examples";
import { examplePath } from "@/content/paths";
import { BULLET_CHECKER_PAGE } from "@/content/tools/bullet-checker";

const PATH = BULLET_CHECKER_PAGE.path;

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getMessages("bulletChecker");
  const format = await getFormat();
  const description = fmt(meta.description, { max: format.number(PASTED_LINES_MAX) });
  return localizedMetadata({ title: meta.title, description, path: PATH });
}

// The first example's weak lines and a strong one, so the sample shows flags and a clean line. Not the first strong
// one: that is the example beside the first weak line.
function sampleLines(examples: readonly RoleExample[]): string[] {
  const lines = examples[0]?.lines ?? [];
  const strong = (lines[1] ?? lines[0])?.strong;
  return [...lines.map((line) => line.weak), ...(strong ? [strong] : [])];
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
  const why = Object.fromEntries(
    Object.entries(lint.help).map(([id, help]) => [id, help.why]),
  ) as Record<LintIssueId, string>;
  const lang = contentLangOf(locale) ?? "en";
  const words: RowWords = {
    lint: { quote: lint.quote, issues: lint.issues },
    why,
    labels: chips,
    locale,
    pairs: Object.fromEntries(
      Object.entries(examplePairs(examples, lang)).map(([id, { slug, ...pair }]) => [
        id,
        { ...pair, href: href(examplePath(slug)) },
      ]),
    ),
  };
  const sample = sampleLines(examples);
  const found = lintLines(sample, lang === "en" ? { kind: "work" } : { kind: "work", lang });
  const link = (chunk: string) => <TextLink href={href(ROUTES.pricing)}>{chunk}</TextLink>;
  return toolPage({
    id: "bullet-checker",
    tool: "bulletChecker",
    path: PATH,
    t,
    privacy: t.tool.privacy,
    stage: (
      <BulletCheckerTool
        t={t.tool}
        words={words}
        sample={sample.join("\n")}
        example={lineRows(sample.slice(0, 2), found, words)}
        fixHref={href(loginHref(ROUTES.studio))}
      />
    ),
    faq: faqItems(
      en.faq,
      t.faq,
      {
        fixes: format.number(PLANS.free.limits.fix),
        pro: PLANS.pro.name,
        proFixes: format.number(PLANS.pro.limits.fix),
      },
      { fix: { link } },
    ),
  });
}
