"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { TextLink } from "@/components/site/text-link";
import { SiteButton } from "@/components/site/button";
import { Icon } from "@/components/site/icons";
import { PLANS } from "@/config/plans";
import { MarkedLine, Verdict } from "@/features/tools/components/shared/answer-parts";
import { Bars, Pill } from "@/features/tools/components/shared/drawn";
import {
  ANSWER_LIST,
  ANSWER_NOTE,
  Answer,
  WORK_LINK,
  WorkColumn,
  WorkActions,
  WorkCheck,
  WorkError,
  WorkForm,
  showAnswer,
} from "@/features/tools/components/shared/workbench";
import { PasteBox } from "@/features/tools/components/shared/paste-box";
import { fmt } from "@/i18n/format";
import { formatFor } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { contentLangOf } from "@/i18n/languages";
import { PASTED_LINES_MAX } from "@/features/resume/lib/lint/pasted";
import { lineRows, linesToCheck, type LineRow, type RowWords } from "./line-rows";

const loadLint = () => import("@/features/resume/lib/lint/bullets");
const warmLint = () => void loadLint().catch(() => undefined);
const loadOpener = () => import("@/features/match-check/components/open-studio");

const UpgradeHost = dynamic(() =>
  import("@/features/account/components/upgrade/upgrade-prompt").then(
    (module) => module.UpgradePromptHost,
  ),
);

type ToolMessages = Messages["bulletChecker"]["tool"];
type LintLines = Awaited<ReturnType<typeof loadLint>>["lintLines"];

// A button is off while it loads, which drops the focus: hand it back after a failure.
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
  example: readonly LineRow[];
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
  const summaryRef = useRef<HTMLDivElement>(null);
  const run = useRef(0);

  const lines = linesToCheck(text);
  const read = lines.slice(0, PASTED_LINES_MAX);
  // Tense reads English only, so the job's end matters there alone.
  const rows =
    lintLines && read.length > 0
      ? lineRows(
          read,
          lintLines(read, lang === "en" ? { kind: "work", ended } : { kind: "work", lang }),
          words,
        )
      : null;
  const shownRows = rows ?? example;
  const flagged = shownRows.filter((row) => row.flags.length > 0).length;
  const error = empty && lines.length === 0 ? t.empty : null;

  useEffect(() => {
    if (!summaryRef.current) return;
    showAnswer(answerRef.current);
    summaryRef.current.focus({ preventScroll: true });
  }, [shown]);

  useEffect(() => {
    if (failed) refocus(boxRef.current?.form?.querySelector<HTMLElement>("[type=submit]"));
  }, [failed]);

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
    <WorkColumn>
      <WorkForm
        title={t.label}
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          void check(text);
        }}
      >
        <PasteBox
          ref={boxRef}
          label={t.label}
          hint={fmt(t.hint, { max: format.number(PASTED_LINES_MAX) })}
          error={error}
          value={text}
          count={lines.length}
          max={PASTED_LINES_MAX}
          format={format}
          placeholder={t.placeholder}
          onFocus={warmLint}
          onText={setText}
          onClear={clear}
        />
        {lang === "en" ? <WorkCheck label={t.ended} checked={ended} onChange={setEnded} /> : null}
        <WorkActions
          submit={t.submit}
          loading={checking}
          problem={failed ? `${t.failed.title}. ${t.failed.body}` : null}
          example={
            text
              ? undefined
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
        example={rows ? null : t.example}
        live={false}
      >
        <div role={rows ? "status" : undefined} className="flex flex-col gap-3">
          <Verdict
            ref={summaryRef}
            className="text-[28px]/[1.2] max-sm:text-[24px]"
            found={
              flagged > 0
                ? fmt(t.result.summary, {
                    flagged: format.number(flagged),
                    total: format.number(shownRows.length),
                  })
                : null
            }
            clean={t.result.clean}
          />
          {flagged > 0 ? <Bars on={flagged} of={shownRows.length} /> : null}
          {lines.length > read.length ? (
            <p className={ANSWER_NOTE}>
              {fmt(t.result.more, { max: format.number(PASTED_LINES_MAX) })}
            </p>
          ) : null}
        </div>
        <ol role="list" className={ANSWER_LIST}>
          {shownRows.map((row, index) => (
            <LineResult
              key={index}
              row={row}
              number={rows ? fmt(t.result.line, { number: format.number(index + 1) }) : undefined}
              t={t.result}
            />
          ))}
        </ol>
        {rows && flagged > 0 ? (
          <div className="flex flex-col items-start gap-3 max-sm:items-stretch">
            <p className="text-[15px]/6 text-pretty text-ink">
              {format.plural(t.cta.body, PLANS.free.limits.fix)}
            </p>
            <FixButton lines={read} href={fixHref} t={t.cta} />
          </div>
        ) : null}
      </Answer>
    </WorkColumn>
  );
}

function LineResult({
  row: { line, flags, words, pair },
  number,
  t,
}: {
  row: LineRow;
  number?: string;
  t: ToolMessages["result"];
}) {
  const kind = flags.length === 0 ? "good" : flags.some((flag) => flag.high) ? "bad" : "half";
  return (
    <MarkedLine kind={kind} label={number} text={line} words={words}>
      {flags.length === 0 ? (
        <p className="text-muted">{t.lineClean}</p>
      ) : number ? (
        <ul role="list" className="flex flex-col gap-3">
          {flags.map((flag, index) => (
            <li key={`${flag.id}-${index}`} className="flex flex-col items-start gap-1.5">
              <Pill>{flag.label}</Pill>
              <p className="text-pretty wrap-anywhere">{flag.text}</p>
              {flag.why ? <p className={ANSWER_NOTE}>{flag.why}</p> : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="flex flex-wrap gap-1.5">
          {flags.map((flag, index) => (
            <Pill key={`${flag.id}-${index}`}>{flag.label}</Pill>
          ))}
        </p>
      )}
      {pair && number ? (
        <div className="flex flex-col items-start gap-2 rounded-xl bg-(--soft) px-4 py-3.5">
          <p className="text-[14px]/5 font-medium text-(--deep)">
            {fmt(t.example.meta, { role: pair.role })}
          </p>
          {pair.weak === line ? (
            <p className="text-pretty">{pair.strong}</p>
          ) : (
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-pretty">
              <dt className="text-(--deep)">{t.example.before}</dt>
              <dd>{pair.weak}</dd>
              <dt className="text-(--deep)">{t.example.after}</dt>
              <dd className="font-medium">{pair.strong}</dd>
            </dl>
          )}
          <TextLink href={pair.href} className={WORK_LINK}>
            {t.example.link}
          </TextLink>
        </div>
      ) : null}
    </MarkedLine>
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
