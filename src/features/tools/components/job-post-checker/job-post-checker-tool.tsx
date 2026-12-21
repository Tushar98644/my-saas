"use client";

import { ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { SiteButton } from "@/components/site/button";
import { Icon } from "@/components/site/icons";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { formatFor } from "@/i18n/intl";
import {
  POST_CHECK_LIMITS,
  type JobPostCheckResponse,
} from "@/features/jobs/lib/feed/post-check-types";
import { LEVELS, ROLE_FAMILIES, type Level, type RoleFamily } from "@/features/jobs/lib/feed/types";
import { PostCheckResult, type PostCheckerWords } from "./post-check-result";

export const JOB_POST_CHECKER_API = "/api/job-post-checker";

type Failure = keyof PostCheckerWords["tool"]["errors"];

export type CheckInput = {
  title: string;
  post: string;
  family: RoleFamily | "";
  level: Level | "";
};

export function checkBody(input: CheckInput): string {
  return JSON.stringify({
    title: input.title.trim(),
    post: input.post,
    ...(input.family ? { family: input.family } : {}),
    ...(input.level ? { level: input.level } : {}),
  });
}

export function failureOf(status: number): Failure {
  if (status === 429) return "busy";
  if (status === 400 || status === 413) return "invalid";
  return "failed";
}

const titleMissing = (title: string) => title.trim().length < 2;

export function JobPostCheckerTool({
  words,
  locale = DEFAULT_LOCALE,
  days,
}: {
  words: PostCheckerWords;
  locale?: Locale;
  days: number;
}) {
  const t = words.tool;
  const format = formatFor(locale);
  const [input, setInput] = useState<CheckInput>({ title: "", post: "", family: "", level: "" });
  const [submitted, setSubmitted] = useState(false);
  const [checking, setChecking] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [result, setResult] = useState<JobPostCheckResponse | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const titleError = submitted && titleMissing(input.title) ? t.jobTitle.missing : null;

  useEffect(() => {
    if (!result) return;
    resultRef.current?.scrollIntoView({ block: "start" });
    resultRef.current?.focus({ preventScroll: true });
  }, [result]);

  const edit = (change: Partial<CheckInput>) => setInput((current) => ({ ...current, ...change }));

  async function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (titleMissing(input.title)) {
      titleRef.current?.focus();
      return;
    }
    setChecking(true);
    setFailure(null);
    try {
      const res = await fetch(JOB_POST_CHECKER_API, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: checkBody(input),
      });
      if (!res.ok) {
        setFailure(failureOf(res.status));
        return;
      }
      setResult((await res.json()) as JobPostCheckResponse);
    } catch {
      setFailure("failed");
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <form onSubmit={(event) => void check(event)} noValidate className="flex flex-col gap-4">
        <p className="flex items-start gap-2 text-sm text-muted">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-pass" aria-hidden />
          {t.privacy}
        </p>
        <Field label={t.jobTitle.label} error={titleError}>
          <Input
            ref={titleRef}
            value={input.title}
            maxLength={POST_CHECK_LIMITS.titleChars}
            autoComplete="off"
            placeholder={t.jobTitle.placeholder}
            onChange={(event) => edit({ title: event.target.value })}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.family.label}>
            <Select
              value={input.family}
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
          <Field label={t.level.label}>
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
        <Field label={t.post.label} hint={t.post.hint}>
          <Textarea
            value={input.post}
            rows={8}
            maxLength={POST_CHECK_LIMITS.postChars}
            onChange={(event) => edit({ post: event.target.value })}
          />
        </Field>
        <div className="sm:mt-2">
          <SiteButton type="submit" size="lg" loading={checking} className="w-full sm:w-auto">
            {t.submit}
            <Icon name="arrow" />
          </SiteButton>
        </div>
      </form>
      {failure ? <Alert variant="error">{t.errors[failure]}</Alert> : null}
      {result ? (
        <div ref={resultRef} tabIndex={-1} className="scroll-mt-24 outline-hidden">
          <PostCheckResult response={result} words={words} days={days} format={format} />
        </div>
      ) : null}
    </div>
  );
}
