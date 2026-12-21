"use client";

import { FileText, Info, RotateCcw, ShieldCheck, TriangleExclamationPoint } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { OttoNote } from "@/components/mascot/otto-note";
import { TextLink } from "@/components/site/text-link";
import { SiteButton } from "@/components/site/button";
import { Icon } from "@/components/site/icons";
import { k } from "@/components/site/kit";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { PLANS } from "@/config/plans";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import { formatFor, type Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { contentLangOf } from "@/i18n/languages";
import { issueText, type LintMessages } from "@/features/resume/lib/lint/i18n";
import { PASTED_LINES_MAX, pastedLines } from "@/features/resume/lib/lint/pasted";
import type { LintContext, LintIssue, LintIssueId } from "@/features/resume/lib/lint/types";
import type { ExamplePair } from "./example-pairs";

// The rules and their word lists load on first use, so the page itself stays light.
const loadLint = () => import("@/features/resume/lib/lint/bullets");
// The studio's store loads only when the visitor takes their lines there.
const loadOpener = () => import("@/features/match-check/components/open-studio");

// Mounts only once a Free account with a resume already saved hands over another one.
const UpgradeHost = dynamic(() =>
  import("@/features/account/components/upgrade/upgrade-prompt").then(
    (module) => module.UpgradePromptHost,
  ),
);

type ToolMessages = Messages["bulletChecker"]["tool"];
type LintLines = Awaited<ReturnType<typeof loadLint>>["lintLines"];

export type LinkedPair = Omit<ExamplePair, "slug"> & { href: string };

export type BulletCheckerProps = {
  t: ToolMessages;
  lint: Pick<LintMessages, "quote" | "issues">;
  // Why each flag matters, from the lint namespace's help.
  why: Readonly<Record<LintIssueId, string>>;
  labels: Messages["studioEditor"]["chips"];
  locale: Locale;
  pairs: Partial<Record<LintIssueId, LinkedPair>>;
  sample: readonly string[];
  // Sign-in, then the studio with the checked lines, in the page's language.
  fixHref: string;
};

export function BulletCheckerTool({
  t,
  lint,
  why,
  labels,
  locale,
  pairs,
  sample,
  fixHref,
}: BulletCheckerProps) {
  const format = formatFor(locale);
  const lang = contentLangOf(locale) ?? "en";
  const [text, setText] = useState("");
  const [ended, setEnded] = useState(false);
  const [lintLines, setLintLines] = useState<LintLines | null>(null);
  const [checking, setChecking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [missing, setMissing] = useState(false);
  const [shown, setShown] = useState(0);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const lines = pastedLines(text);
  const read = lines.slice(0, PASTED_LINES_MAX);
  // Tense reads English only, so the job's end matters there alone.
  const context: LintContext = lang === "en" ? { kind: "work", ended } : { kind: "work", lang };
  // Once checked, results follow the text as it's edited.
  const results = lintLines && read.length > 0 ? lintLines(read, context) : null;
  const sampleText = sample.join("\n");

  useEffect(() => {
    if (shown === 0) return;
    resultRef.current?.scrollIntoView({ block: "start" });
    resultRef.current?.focus({ preventScroll: true });
  }, [shown]);

  async function run() {
    setChecking(true);
    setFailed(false);
    try {
      const engine = (await loadLint()).lintLines;
      setLintLines(() => engine);
      setShown((count) => count + 1);
    } catch {
      setFailed(true);
    } finally {
      setChecking(false);
    }
  }

  async function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lines.length === 0) {
      setMissing(true);
      textRef.current?.focus();
      return;
    }
    setMissing(false);
    await run();
  }

  function trySample() {
    setText(sampleText);
    setMissing(false);
    void run();
  }

  function clear() {
    setText("");
    setLintLines(null);
    textRef.current?.focus();
  }

  const prefetch = () => void loadLint().catch(() => undefined);

  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <form onSubmit={(event) => void check(event)} noValidate className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <p className="flex items-start gap-2 text-sm text-muted">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-pass" aria-hidden />
            {t.privacy}
          </p>
          {text === "" && sampleText !== "" ? (
            <SiteButton
              variant="ghost"
              size="sm"
              onPointerEnter={prefetch}
              onFocus={prefetch}
              onClick={trySample}
            >
              <FileText />
              {t.sample.try}
            </SiteButton>
          ) : text !== "" && text === sampleText ? (
            <SiteButton variant="quiet" size="sm" onClick={clear}>
              <RotateCcw />
              {t.sample.clear}
            </SiteButton>
          ) : null}
        </div>
        <Field
          label={t.label}
          hideLabel
          error={missing && lines.length === 0 ? t.empty : null}
          hint={fmt(t.hint, { max: format.number(PASTED_LINES_MAX) })}
        >
          <Textarea
            ref={textRef}
            value={text}
            rows={6}
            placeholder={t.placeholder}
            className="min-h-40 sm:min-h-56"
            onFocus={prefetch}
            onChange={(event) => setText(event.target.value)}
          />
        </Field>
        {lang === "en" ? (
          <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={ended}
              onChange={(event) => setEnded(event.target.checked)}
              className="size-4 shrink-0 cursor-pointer accent-ink"
            />
            {t.ended}
          </label>
        ) : null}
        <div className="sm:mt-2">
          <SiteButton type="submit" size="lg" loading={checking} className="w-full sm:w-auto">
            {t.submit}
            <Icon name="arrow" />
          </SiteButton>
        </div>
      </form>

      {failed ? (
        <Alert variant="error" title={t.failed.title}>
          {t.failed.body}
        </Alert>
      ) : null}
      {results ? (
        <div
          ref={resultRef}
          tabIndex={-1}
          role="region"
          aria-label={t.result.title}
          className="flex scroll-mt-24 flex-col gap-4 outline-hidden"
        >
          <BulletResults
            lines={read}
            results={results}
            extra={lines.length - read.length}
            t={t}
            lint={lint}
            why={why}
            labels={labels}
            pairs={pairs}
            format={format}
            fixHref={fixHref}
          />
        </div>
      ) : null}
    </div>
  );
}

function BulletResults({
  lines,
  results,
  extra,
  t,
  lint,
  why,
  labels,
  pairs,
  format,
  fixHref,
}: {
  lines: readonly string[];
  results: readonly (readonly LintIssue[])[];
  extra: number;
  format: Format;
} & Pick<BulletCheckerProps, "t" | "lint" | "why" | "labels" | "pairs" | "fixHref">) {
  const flagged = results.filter((issues) => issues.length > 0).length;
  const summary =
    flagged === 0
      ? t.result.clean
      : fmt(t.result.summary, {
          flagged: format.number(flagged),
          total: format.number(lines.length),
        });
  // Each example shows once, beside the first line it answers.
  const paired = new Set<LintIssueId>();
  const pairOf = (issues: readonly LintIssue[]) => {
    const top = issues[0];
    const pair = top && !paired.has(top.id) ? pairs[top.id] : undefined;
    if (top && pair) paired.add(top.id);
    return pair;
  };
  return (
    <>
      <OttoNote meta={t.result.title} message={summary} />
      {extra > 0 ? (
        <Alert variant="info">{fmt(t.result.more, { max: format.number(PASTED_LINES_MAX) })}</Alert>
      ) : null}
      <ol role="list" className="divide-y divide-border border-y border-border">
        {lines.map((line, index) => (
          <LineResult
            key={index}
            number={format.number(index + 1)}
            line={line}
            issues={results[index] ?? []}
            pair={pairOf(results[index] ?? [])}
            t={t}
            lint={lint}
            why={why}
            labels={labels}
            locale={format.locale}
          />
        ))}
      </ol>
      {flagged > 0 ? (
        <OttoNote live={false} message={format.plural(t.cta.body, PLANS.free.limits.fix)}>
          <FixButton lines={lines} href={fixHref} t={t.cta} />
        </OttoNote>
      ) : null}
    </>
  );
}

function FixButton({
  lines,
  href,
  t,
}: {
  lines: readonly string[];
  href: string;
  t: ToolMessages["cta"];
}) {
  const router = useRouter();
  const [opening, setOpening] = useState(false);
  const [upgrade, setUpgrade] = useState(false);
  const [failed, setFailed] = useState(false);

  function prepare() {
    router.prefetch(href);
    void loadOpener().catch(() => undefined);
  }

  async function open() {
    setOpening(true);
    setFailed(false);
    try {
      const { openStudioWithLines } = await loadOpener();
      // "Replace it" in the prompt trashes the old resume and runs this again.
      if (await openStudioWithLines(lines, () => void open())) {
        router.push(href);
        return;
      }
      setUpgrade(true);
    } catch {
      setFailed(true);
    }
    setOpening(false);
  }

  return (
    <div className="flex w-full flex-col items-start gap-2">
      <SiteButton
        size="lg"
        loading={opening}
        className="w-full sm:w-auto"
        onPointerEnter={prepare}
        onFocus={prepare}
        onClick={() => void open()}
      >
        {t.button}
        <Icon name="arrow" />
      </SiteButton>
      <p className="text-sm text-subtle">{t.note}</p>
      {failed ? (
        <p role="alert" className="text-sm font-medium text-fail-ink">
          {t.failed}
        </p>
      ) : null}
      {upgrade ? <UpgradeHost /> : null}
    </div>
  );
}

function LineResult({
  number,
  line,
  issues,
  pair,
  t,
  lint,
  why,
  labels,
  locale,
}: {
  number: string;
  line: string;
  issues: readonly LintIssue[];
  pair: LinkedPair | undefined;
  t: ToolMessages;
  lint: BulletCheckerProps["lint"];
  why: BulletCheckerProps["why"];
  labels: BulletCheckerProps["labels"];
  locale: Locale;
}) {
  return (
    <li className="flex flex-col gap-3 py-6">
      <p className="flex flex-col gap-1.5 text-base/7 text-pretty text-ink">
        <span className={k.small}>{fmt(t.result.line, { number })}</span>
        {line}
      </p>
      {issues.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-muted">
          <Icon name="check" className="text-pass" />
          {t.result.lineClean}
        </p>
      ) : (
        <ul role="list" className="flex flex-col gap-3">
          {issues.map((issue, index) => (
            <li key={`${issue.id}-${index}`} className="flex flex-col items-start gap-1">
              <Badge variant={issue.severity === "high" ? "warn" : "neutral"}>
                {issue.severity === "high" ? (
                  <TriangleExclamationPoint aria-hidden />
                ) : (
                  <Info aria-hidden />
                )}
                {labels[issue.id]}
              </Badge>
              <p className="text-sm/6 text-pretty text-ink">{issueText(issue, lint, locale)}</p>
              <p className="text-sm/6 text-pretty text-muted">{why[issue.id]}</p>
            </li>
          ))}
        </ul>
      )}
      {pair ? (
        <div className="flex flex-col gap-3 rounded-2xl bg-surface p-4 text-sm/6 shadow-(--sh-1) ring-1 ring-(--line)">
          <p className="text-subtle">{fmt(t.result.example.meta, { role: pair.role })}</p>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <dt className={k.small}>{t.result.example.before}</dt>
              <dd className="text-pretty text-muted">{pair.weak}</dd>
            </div>
            <div className="flex flex-col gap-1.5">
              <dt className={k.small}>{t.result.example.after}</dt>
              <dd className="text-pretty text-ink">{pair.strong}</dd>
            </div>
          </dl>
          <TextLink href={pair.href} className="w-fit">
            {t.result.example.link}
          </TextLink>
        </div>
      ) : null}
    </li>
  );
}
