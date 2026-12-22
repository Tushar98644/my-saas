"use client";

import { Info, TriangleExclamationPoint } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { TextLink } from "@/components/site/text-link";
import { SiteButton } from "@/components/site/button";
import { Icon } from "@/components/site/icons";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { PLANS } from "@/config/plans";
import {
  ANSWER_LIST,
  ANSWER_NOTE,
  Answer,
  ExampleTag,
  FieldHint,
  WORK_BOX,
  WORK_LINK,
  Workbench,
  WorkActions,
  WorkCheck,
  WorkError,
  WorkForm,
  showAnswer,
} from "@/features/tools/components/shared/workbench";
import { fmt } from "@/i18n/format";
import { formatFor } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { contentLangOf } from "@/i18n/languages";
import { PASTED_LINES_MAX } from "@/features/resume/lib/lint/pasted";
import { cn } from "@/lib/utils";
import { lineRows, linesToCheck, type LineRow, type RowWords } from "./line-rows";

// The rules and their word lists load on first use, so the page itself stays light.
const loadLint = () => import("@/features/resume/lib/lint/bullets");
const warmLint = () => void loadLint().catch(() => undefined);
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

// A button is off while it loads, which drops the focus: after a failure it goes back, so Enter tries again.
function refocus(button: HTMLElement | null | undefined): void {
  if (document.activeElement === document.body) button?.focus({ preventScroll: true });
}

export function BulletCheckerTool({
  t,
  words,
  sample,
  example,
  fixHref,
}: {
  t: ToolMessages;
  words: RowWords;
  sample: string;
  // The sample's own result, shown until there is one.
  example: readonly LineRow[];
  // Sign-in, then the studio with the checked lines, in the page's language.
  fixHref: string;
}) {
  const format = formatFor(words.locale);
  const lang = contentLangOf(words.locale) ?? "en";
  const [text, setText] = useState("");
  const [ended, setEnded] = useState(false);
  const [lintLines, setLintLines] = useState<LintLines | null>(null);
  const [checking, setChecking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [shown, setShown] = useState(0);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const answerRef = useRef<HTMLElement>(null);
  const summaryRef = useRef<HTMLParagraphElement>(null);
  const run = useRef(0);

  const lines = linesToCheck(text);
  const read = lines.slice(0, PASTED_LINES_MAX);
  // Once checked, the answer follows the text as it's edited. Tense reads English only, so the job's end matters there
  // alone.
  const rows =
    lintLines && read.length > 0
      ? lineRows(
          read,
          lintLines(read, lang === "en" ? { kind: "work", ended } : { kind: "work", lang }),
          words,
        )
      : null;
  const flagged = rows?.filter((row) => row.flags.length > 0).length ?? 0;
  const error = empty && lines.length === 0 ? t.empty : null;

  useEffect(() => {
    // None yet, or the box was emptied while the check loaded.
    if (!summaryRef.current) return;
    showAnswer(answerRef.current);
    summaryRef.current.focus({ preventScroll: true });
  }, [shown]);

  useEffect(() => {
    if (failed) refocus(boxRef.current?.form?.querySelector<HTMLElement>("[type=submit]"));
  }, [failed]);

  // The form stays in view beside a long answer: once that is cleared the page is short, and the box far above.
  function toBox() {
    boxRef.current?.focus({ preventScroll: true });
    requestAnimationFrame(() => boxRef.current?.scrollIntoView({ block: "nearest" }));
  }

  async function check(value: string) {
    const none = linesToCheck(value).length === 0;
    setEmpty(none);
    setFailed(false);
    if (none) {
      toBox();
      return;
    }
    const id = ++run.current;
    setChecking(true);
    const engine = await loadLint().catch(() => null);
    // Cleared while it loaded: the reader is back in the box.
    if (id !== run.current) return;
    setChecking(false);
    if (!engine) {
      setFailed(true);
      return;
    }
    setLintLines(() => engine.lintLines);
    setShown((count) => count + 1);
  }

  function clear() {
    run.current++;
    setText("");
    setLintLines(null);
    setChecking(false);
    setEmpty(false);
    setFailed(false);
    toBox();
  }

  return (
    <Workbench>
      <WorkForm
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          void check(text);
        }}
      >
        <Field
          label={t.label}
          error={error}
          hint={
            error ? null : (
              <FieldHint
                text={fmt(t.hint, { max: format.number(PASTED_LINES_MAX) })}
                length={lines.length}
                max={PASTED_LINES_MAX}
                format={format}
              />
            )
          }
        >
          <Textarea
            ref={boxRef}
            // Over site.css's own margin for anything with an id, which leaves the label behind the page's bar.
            className={cn(WORK_BOX, "scroll-mt-40!")}
            placeholder={t.placeholder}
            value={text}
            onFocus={warmLint}
            onChange={(event) => setText(event.target.value)}
          />
        </Field>
        {lang === "en" ? <WorkCheck label={t.ended} checked={ended} onChange={setEnded} /> : null}
        <WorkActions
          submit={t.submit}
          loading={checking}
          problem={failed ? `${t.failed.title}. ${t.failed.body}` : null}
          example={
            text
              ? { label: t.sample.clear, onClick: clear }
              : {
                  label: t.sample.try,
                  onPointerEnter: warmLint,
                  onFocus: warmLint,
                  onClick: () => {
                    setText(sample);
                    void check(sample);
                  },
                }
          }
        />
      </WorkForm>

      <Answer
        ref={answerRef}
        id="bullet-answer"
        title={t.result.title}
        tag={rows ? null : <ExampleTag>{t.example}</ExampleTag>}
        live={false}
      >
        {rows ? (
          <div className="flex flex-col gap-1 text-sm/6 text-pretty">
            <p
              ref={summaryRef}
              tabIndex={-1}
              role="status"
              className="font-medium text-ink tabular-nums outline-hidden"
            >
              {flagged === 0
                ? t.result.clean
                : fmt(t.result.summary, {
                    flagged: format.number(flagged),
                    total: format.number(rows.length),
                  })}
            </p>
            {lines.length > read.length ? (
              <p className="text-muted">
                {fmt(t.result.more, { max: format.number(PASTED_LINES_MAX) })}
              </p>
            ) : null}
          </div>
        ) : null}
        <ol role="list" className={cn(ANSWER_LIST, "*:py-4")}>
          {(rows ?? example).map((row, index) => (
            <LineResult
              key={index}
              row={row}
              number={fmt(t.result.line, { number: format.number(index + 1) })}
              t={t.result}
            />
          ))}
        </ol>
        {flagged > 0 ? (
          <div className="flex flex-col items-start gap-3 max-sm:items-stretch">
            <p className="text-sm/6 text-pretty text-ink">
              {format.plural(t.cta.body, PLANS.free.limits.fix)}
            </p>
            <FixButton lines={read} href={fixHref} t={t.cta} />
          </div>
        ) : null}
      </Answer>
    </Workbench>
  );
}

function LineResult({
  row: { line, flags, pair },
  number,
  t,
}: {
  row: LineRow;
  number: string;
  t: ToolMessages["result"];
}) {
  return (
    <li className="flex flex-col gap-3">
      <div className="min-w-0">
        <p className="text-[0.8125rem]/6 text-muted tabular-nums">{number}</p>
        <p className="text-[0.9375rem]/6 break-words text-ink">{line}</p>
      </div>
      {flags.length === 0 ? (
        <p className="flex items-center gap-2 text-muted">
          <Icon name="check" className="text-accent" />
          {t.lineClean}
        </p>
      ) : (
        <ul role="list" className="flex flex-col gap-3">
          {flags.map((flag, index) => {
            const Mark = flag.high ? TriangleExclamationPoint : Info;
            return (
              <li key={`${flag.id}-${index}`} className="grid grid-cols-[auto_1fr] gap-x-2">
                <Mark
                  className={cn("mt-1 size-4", flag.high ? "text-fail-ink" : "text-muted")}
                  aria-hidden
                />
                <div className="min-w-0 text-pretty">
                  <p className="font-semibold">{flag.label}</p>
                  <p className="break-words">{flag.text}</p>
                  {flag.why ? <p className={ANSWER_NOTE}>{flag.why}</p> : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {pair ? (
        <div className="flex min-w-0 flex-col items-start gap-1">
          <p className={ANSWER_NOTE}>{fmt(t.example.meta, { role: pair.role })}</p>
          {pair.weak === line ? (
            // An example made of this very line has only its stronger half to add.
            <p className="text-pretty">{pair.strong}</p>
          ) : (
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-pretty">
              <dt className="text-muted">{t.example.before}</dt>
              <dd className="text-muted">{pair.weak}</dd>
              <dt className="text-muted">{t.example.after}</dt>
              <dd>{pair.strong}</dd>
            </dl>
          )}
          <TextLink href={pair.href} className={WORK_LINK}>
            {t.example.link}
          </TextLink>
        </div>
      ) : null}
    </li>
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
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (failed) refocus(buttonRef.current);
  }, [failed]);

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
    <div className="flex flex-col items-start gap-2 max-sm:items-stretch">
      <SiteButton
        ref={buttonRef}
        variant="ghost"
        loading={opening}
        onPointerEnter={prepare}
        onFocus={prepare}
        onClick={() => void open()}
      >
        {t.button}
        <Icon name="arrow" />
      </SiteButton>
      {failed ? <WorkError>{t.failed}</WorkError> : <p className={ANSWER_NOTE}>{t.note}</p>}
      {upgrade ? <UpgradeHost /> : null}
    </div>
  );
}
