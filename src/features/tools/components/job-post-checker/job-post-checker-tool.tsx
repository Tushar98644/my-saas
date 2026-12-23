"use client";

import { useId, useRef, useState } from "react";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Answer,
  ExampleTag,
  FieldHint,
  StaleNote,
  WORK_BOX,
  Workbench,
  WorkActions,
  WorkError,
  WorkForm,
  showAnswer,
} from "@/features/tools/components/shared/workbench";
import type { Locale } from "@/i18n/config";
import { formatFor } from "@/i18n/intl";
import { isApiError } from "@/lib/api/account";
import { tools } from "@/lib/api/tools";
import {
  POST_CHECK_LIMITS,
  type JobPostCheckResponse,
} from "@/features/jobs/lib/facts/post-check-types";
import { LEVELS, ROLE_FAMILIES, type Level, type RoleFamily } from "@/features/jobs/lib/types";
import { PostCheckResult, type Compared, type PostCheckerWords } from "./post-check-result";

type Failure = keyof PostCheckerWords["tool"]["errors"];

type CheckInput = {
  title: string;
  post: string;
  family: RoleFamily | "";
  level: Level | "";
};

const MIN_TITLE = 2;

const EMPTY: CheckInput = { title: "", post: "", family: "", level: "" };

// The checker's own answer for the example post on 22 December 2026, less one skill, shown until there is another.
const EXAMPLE: Compared = {
  asked: 5,
  posted: true,
  check: {
    family: "engineering",
    level: "senior",
    similar: 21752,
    years: {
      naming: 28,
      median: 5,
      buckets: { upToOne: 72, two: 1, threeToFour: 5, fivePlus: 21 },
      atLeastAsked: 21,
    },
    skills: [
      { name: "Python", share: 22, named: true },
      { name: "AWS", share: 17, named: true },
      { name: "CI/CD", share: 17, named: false },
      { name: "Kubernetes", share: 13, named: false },
      { name: "TypeScript", share: 11, named: false },
      { name: "Azure", share: 10, named: false },
    ],
  },
};

const checkBody = (input: CheckInput) => ({
  title: input.title.trim(),
  post: input.post,
  ...(input.family ? { family: input.family } : {}),
  ...(input.level ? { level: input.level } : {}),
});
const sentAs = (input: CheckInput) => JSON.stringify(checkBody(input));

function failureOf(status: number): Failure {
  if (status === 429) return "busy";
  if (status === 400 || status === 413) return "invalid";
  return "failed";
}

export function JobPostCheckerTool({
  words,
  locale,
  days,
}: {
  words: PostCheckerWords;
  locale: Locale;
  days: number;
}) {
  const t = words.tool;
  const format = formatFor(locale);
  const formId = useId();
  const lineId = useId();
  const [input, setInput] = useState(EMPTY);
  const [checking, setChecking] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  // `body`: what was sent, so a change since then shows.
  const [wrong, setWrong] = useState<{ field: "title" | "family"; body: string } | null>(null);
  const [checked, setChecked] = useState<{ compared: Compared; body: string } | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const familyRef = useRef<HTMLSelectElement>(null);
  const answerRef = useRef<HTMLElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const latest = useRef(0);

  const edit = (change: Partial<CheckInput>) => setInput((current) => ({ ...current, ...change }));
  const body = sentAs(input);
  // Only a title ends "no title"; any change may settle the role family.
  const stillWrong =
    wrong?.field === "title" ? input.title.trim().length < MIN_TITLE : wrong?.body === body;
  const error = stillWrong ? wrong?.field : null;

  async function compare(next: CheckInput) {
    const id = ++latest.current;
    const body = sentAs(next);
    setFailure(null);
    setWrong(null);
    if (next.title.trim().length < MIN_TITLE) {
      setWrong({ field: "title", body });
      titleRef.current?.focus();
      return;
    }
    setChecking(true);
    let answer: JobPostCheckResponse | Failure;
    try {
      answer = await tools.checkPost(checkBody(next));
    } catch (error) {
      answer = isApiError(error) ? failureOf(error.status) : "failed";
    }
    // Cleared or asked again meanwhile.
    if (id !== latest.current) return;
    setChecking(false);
    if (typeof answer === "string") {
      setFailure(answer);
      // The button is off while it works, so a keyboard loses its place there.
      requestAnimationFrame(() => {
        if (document.activeElement === document.body)
          submitRef.current?.focus({ preventScroll: true });
      });
    } else if (!answer.check) {
      setWrong({ field: "family", body });
      // What is wrong stands between the title and this box, so both come into view.
      familyRef.current?.focus({ preventScroll: true });
      titleRef.current?.scrollIntoView({ block: "nearest" });
    } else {
      const { check, read } = answer;
      setChecked({
        compared: { check, asked: read.asked, posted: next.post.trim() !== "" },
        body,
      });
      requestAnimationFrame(() => showAnswer(answerRef.current));
    }
  }

  function clear() {
    latest.current++;
    setInput(EMPTY);
    setChecking(false);
    setFailure(null);
    setWrong(null);
    setChecked(null);
    titleRef.current?.focus();
  }

  function trySample() {
    const sample = { ...EMPTY, title: t.sample.title, post: t.sample.post };
    setInput(sample);
    void compare(sample);
  }

  return (
    <Workbench>
      <WorkForm
        id={formId}
        onSubmit={(event) => {
          event.preventDefault();
          if (!checking) void compare(input);
        }}
      >
        <div className="flex flex-wrap gap-x-4 gap-y-5">
          <Field label={t.jobTitle.label} className="w-full">
            <Input
              ref={titleRef}
              className="scroll-mt-40"
              value={input.title}
              maxLength={POST_CHECK_LIMITS.titleChars}
              autoComplete="off"
              placeholder={t.jobTitle.placeholder}
              invalid={error === "title"}
              aria-describedby={lineId}
              onChange={(event) => edit({ title: event.target.value })}
            />
          </Field>
          <div className="-mt-3 w-full">
            {error ? (
              <WorkError id={lineId}>
                {error === "title" ? t.jobTitle.missing : t.family.unread}
              </WorkError>
            ) : (
              <p id={lineId} className="text-sm text-muted">
                {t.jobTitle.hint}
              </p>
            )}
          </div>
          <Field label={t.family.label} className="w-full sm:w-[calc(50%-8px)]">
            <Select
              ref={familyRef}
              value={input.family}
              invalid={error === "family"}
              aria-describedby={error === "family" ? lineId : undefined}
              onChange={(event) => edit({ family: event.target.value as RoleFamily | "" })}
            >
              <option value="">{t.family.read}</option>
              {ROLE_FAMILIES.map((family) => (
                <option key={family} value={family}>
                  {words.families[family]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t.level.label} className="w-full sm:w-[calc(50%-8px)]">
            <Select
              value={input.level}
              onChange={(event) => edit({ level: event.target.value as Level | "" })}
            >
              <option value="">{t.level.read}</option>
              {LEVELS.map((level) => (
                <option key={level} value={level}>
                  {words.levels[level]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field
          label={t.post.label}
          hint={
            <FieldHint
              text={t.post.hint}
              length={input.post.length}
              max={POST_CHECK_LIMITS.postChars}
              format={format}
            />
          }
        >
          <Textarea
            className={WORK_BOX}
            value={input.post}
            maxLength={POST_CHECK_LIMITS.postChars}
            placeholder={t.post.placeholder}
            onChange={(event) => edit({ post: event.target.value })}
          />
        </Field>
        <WorkActions
          submit={t.submit}
          submitRef={submitRef}
          loading={checking}
          problem={failure ? t.errors[failure] : null}
          example={
            checked || Object.values(input).some(Boolean)
              ? { label: t.sample.clear, onClick: clear }
              : { label: t.sample.try, onClick: trySample }
          }
        />
      </WorkForm>

      <Answer
        ref={answerRef}
        id="post-answer"
        title={t.result.title}
        tag={checked ? null : <ExampleTag>{t.example}</ExampleTag>}
      >
        {checked && checked.body !== body ? (
          <StaleNote text={t.stale.text} again={t.stale.again} form={formId} />
        ) : null}
        <PostCheckResult
          // A new answer is drawn anew, so it is read out whole.
          key={checked?.body}
          compared={checked?.compared ?? EXAMPLE}
          example={!checked}
          words={words}
          days={days}
          format={format}
        />
      </Answer>
    </Workbench>
  );
}
