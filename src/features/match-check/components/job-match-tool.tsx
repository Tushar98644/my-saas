"use client";

import { useEffect, useEffectEvent, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { OttoNote } from "@/components/mascot/otto-note";
import { TEXT_LIMITS } from "@/config/plans";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { formatFor } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { MessagesContext } from "@/i18n/provider";
import type { RecruiterReport } from "@/features/resume/lib/checks/types";
import type { MatchCheck } from "@/features/match-check/lib/check";
import { focusUpload } from "@/features/tools/components/shared/upload-box";
import {
  FieldHint,
  StaleWords,
  TwoInputs,
  WorkActions,
} from "@/features/tools/components/shared/workbench";
import type { FileFixWords } from "@/features/match-check/lib/facts";
import type { MatchScore } from "@/features/match-check/lib/score";
import { matchHeadline, matchOtto, type MatchCheckMessages } from "@/features/match-check/lib/copy";
import { scoreLabel } from "@/features/match-check/lib/score-copy";
import { JOB_MATCH_PARAM } from "@/content/paths";
import {
  jobDraft,
  jobLinkParam,
  postProblem,
  resumeProblem,
  type JobMode,
  type ResumeMode,
} from "./inputs";
import { JobPostCard } from "./job-post-card";
import { type Example, MatchExample } from "./match-example";
import { MatchResult } from "./match-result";
import { ResumeCard } from "./resume-card";
import { readResumeFile, type ResumeFile } from "./resume-file";
import type { SampleTexts } from "./sample";
import { useJobLink } from "./use-job-link";

type Result = {
  check: MatchCheck;
  score: MatchScore | null;
  // What was checked, and the ways in it came by.
  resume: string;
  job: string;
  mode: ResumeMode;
  jobMode: JobMode;
  sample: boolean;
};
type Typed = { mode: ResumeMode; resume: string; jobMode: JobMode; job: string };

const loadChecker = () => import("@/features/match-check/lib/from-text");
const loadSample = () => import("./sample");
// Ahead of the press. A file that didn't load is asked for again then, and says so.
const warm = (load: () => Promise<unknown>) => () => void load().catch(() => undefined);
const warmChecker = warm(loadChecker);
const warmSample = warm(loadSample);

// The words of the file box's own checks.
export type FileWords = Pick<Messages["ui"], "dropOne" | "fileCheck">;

// The page passes its language's words and locale from the server; the browser gets no other messages.
// `fileFixes`: the file checks' fixes in the reader's language, for the score's list of changes.
export function JobMatchTool({
  t,
  locale = DEFAULT_LOCALE,
  fileFixes,
  fileWords,
  example,
}: {
  t: MatchCheckMessages;
  locale?: Locale;
  fileFixes?: FileFixWords;
  fileWords: FileWords;
  // The sample's own result, shown until there is one.
  example: Example;
}) {
  const format = formatFor(locale);
  const formId = useId();
  const provided = useMemo(
    () => ({ locale, messages: { ui: fileWords as Messages["ui"] } }),
    [locale, fileWords],
  );
  const [mode, setMode] = useState<ResumeMode>("paste");
  const [resumeText, setResumeText] = useState("");
  const [upload, setUpload] = useState<ResumeFile>({ status: "idle" });
  const [jobMode, setJobMode] = useState<JobMode>("paste");
  const [jobText, setJobText] = useState("");
  const [sample, setSample] = useState<SampleTexts | null>(null);
  const [typed, setTyped] = useState<Typed | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [failed, setFailed] = useState(false);
  const resumeRef = useRef<HTMLTextAreaElement>(null);
  const jobRef = useRef<HTMLTextAreaElement>(null);
  const linkRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const uploadRef = useRef<HTMLDivElement>(null);
  const uploadId = useRef(0);
  const fileRead = useRef<Promise<ResumeFile> | null>(null);
  // The box to go to once its tab is open.
  const goTo = useRef<JobMode | null>(null);

  function openPost(next: JobMode) {
    setJobMode(next);
    const box = (next === "paste" ? jobRef : linkRef).current;
    if (box) box.focus();
    else goTo.current = next;
  }
  const showPost = () => openPost("paste");

  const reader = useJobLink({
    onRead: setJobText,
    onPost: (text) => {
      setJobText(text);
      showPost();
    },
    t,
  });

  // Errors come with a press of the button, and only for the ways in open at the time.
  const changeMode = (next: ResumeMode) => {
    setMode(next);
    setSubmitted(false);
  };
  const changeJobMode = (next: JobMode) => {
    setJobMode(next);
    setSubmitted(false);
  };

  // With a link the post is the one it leads to, whatever is in the other tab.
  const linked = reader.read?.ok ? reader.read.text : null;
  const link = reader.link.trim();
  const jobProblem =
    jobMode === "paste"
      ? postProblem(jobText, t, format)
      : linked !== null
        ? postProblem(linked, t, format)
        : link
          ? null
          : t.link.problems.empty;
  const resumeError = submitted ? resumeProblem(mode, resumeText, upload, t) : null;
  const jobError = submitted ? jobProblem : null;
  const resumeUsed = mode === "upload" ? (upload.status === "read" ? upload.text : "") : resumeText;
  const jobUsed = jobMode === "link" ? (linked ?? link) : jobText;
  // An empty box in a tab that was only looked at changes nothing.
  const changed = (now: string, was: string, sameTab: boolean) =>
    now !== was && (sameTab || now !== "");
  const stale =
    result !== null &&
    (changed(resumeUsed, result.resume, mode === result.mode) ||
      changed(jobUsed, result.job, jobMode === result.jobMode));
  const usingSample =
    sample !== null && mode === "paste" && resumeText === sample.resume && jobText === sample.job;

  useEffect(() => {
    if (!result) return;
    resultRef.current?.scrollIntoView({ block: "start" });
    resultRef.current?.focus({ preventScroll: true });
  }, [result]);

  useEffect(() => {
    const box = goTo.current && (goTo.current === "paste" ? jobRef : linkRef).current;
    if (!box) return;
    goTo.current = null;
    box.focus();
  });

  function readPastedLink(link: string) {
    setJobMode("link");
    reader.edit(link);
    void reader.readLink(link);
  }

  // Guide pages link here with ?job=<link>, so the post is read before the resume is in.
  const prefill = useEffectEvent(readPastedLink);
  useEffect(() => {
    // A tick later, so a client-side arrival has already put its address in the bar.
    const timer = window.setTimeout(() => {
      const link = jobLinkParam(new URLSearchParams(window.location.search).get(JOB_MATCH_PARAM));
      if (link) prefill(link);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function readFile(file: File) {
    const id = ++uploadId.current;
    setUpload({ status: "reading", file });
    const reading = readResumeFile(file, t);
    fileRead.current = reading;
    const next = await reading;
    if (id === uploadId.current) setUpload(next);
  }

  async function run(
    { resume, job, mode, jobMode, sample }: Omit<Result, "check" | "score">,
    posting: ReturnType<typeof jobDraft>,
    report: RecruiterReport | null = null,
  ) {
    const { matchFromText } = await loadChecker();
    const { check, score } = matchFromText(resume, job, {
      top: t.result.places.top,
      job: { title: posting.title, location: posting.posting?.location },
      file: report ? { checks: report.checks, fixes: fileFixes } : null,
    });
    setResult({ check, score, resume, job, mode, jobMode, sample });
  }

  // One press at a time; whatever stops it is said above the button.
  async function working(work: () => Promise<void>) {
    setChecking(true);
    setFailed(false);
    try {
      await work();
    } catch {
      setFailed(true);
    } finally {
      setChecking(false);
    }
  }

  async function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (checking) return;
    setSubmitted(true);
    const unread = jobMode === "link" && linked === null && link !== "";
    if (resumeProblem(mode, resumeText, upload, t)) {
      // The link is read meanwhile, so the post is ready by the time the resume is.
      if (unread) void reader.readLink();
      if (mode === "paste") resumeRef.current?.focus();
      else focusUpload(uploadRef.current);
      return;
    }
    if (jobProblem) {
      (jobMode === "paste" ? jobRef : linkRef).current?.focus();
      return;
    }
    await working(async () => {
      const [file, outcome] = await Promise.all([
        mode === "upload" && upload.status === "reading" ? fileRead.current : upload,
        unread ? reader.readLink() : { text: linked ?? jobText, read: reader.latest },
      ]);
      const uploaded = mode === "upload" ? (file?.status === "read" ? file : null) : undefined;
      if (uploaded === null) {
        focusUpload(uploadRef.current);
        return;
      }
      if (!outcome || postProblem(outcome.text, t, format)) {
        linkRef.current?.focus();
        return;
      }
      await run(
        {
          resume: uploaded?.text ?? resumeText,
          job: jobMode === "paste" ? jobText : outcome.text,
          mode,
          jobMode,
          sample: false,
        },
        jobDraft(jobMode === "paste" ? jobText : outcome.text, outcome.read),
        uploaded?.report,
      );
    });
  }

  async function trySample() {
    await working(async () => {
      const texts = (await loadSample()).sampleTexts();
      const own =
        resumeText.trim() !== "" ||
        jobText.trim() !== "" ||
        mode === "upload" ||
        jobMode === "link";
      setTyped(own ? { mode, resume: resumeText, jobMode, job: jobText } : null);
      // Stops a link still being read from replacing the sample post when it lands.
      reader.edit(reader.link);
      setSample(texts);
      setMode("paste");
      setJobMode("paste");
      setResumeText(texts.resume);
      setJobText(texts.job);
      setSubmitted(false);
      await run(
        { ...texts, mode: "paste", jobMode: "paste", sample: true },
        jobDraft(texts.job, null),
      );
    });
  }

  // The same resume with the next post.
  function nextJob() {
    setJobText("");
    reader.edit("");
    setResult(null);
    setSubmitted(false);
    openPost(jobMode);
  }

  function leaveSample() {
    setMode(typed?.mode ?? "paste");
    setResumeText(typed?.resume ?? "");
    setJobMode(typed?.jobMode ?? "paste");
    setJobText(typed?.job ?? "");
    setTyped(null);
    setResult(null);
    setSubmitted(false);
    resumeRef.current?.focus();
  }

  const secondButton = usingSample
    ? { label: typed ? t.sample.putBack : t.sample.clear, onClick: leaveSample }
    : result && !result.sample
      ? { label: t.sample.next, onClick: nextJob }
      : {
          label: t.sample.try,
          onPointerEnter: warmSample,
          onFocus: warmSample,
          onClick: () => void trySample(),
        };

  return (
    <MessagesContext value={provided}>
      <div data-tool="" className="mx-auto flex max-w-270 flex-col gap-6 max-sm:gap-4">
        <TwoInputs
          id={formId}
          onSubmit={(event) => void check(event)}
          actions={
            <WorkActions
              submit={t.submit}
              loading={checking}
              problem={failed ? `${t.failed.title}. ${t.failed.body}` : null}
              example={secondButton}
            />
          }
        >
          <ResumeCard
            mode={mode}
            onModeChange={changeMode}
            text={resumeText}
            onTextChange={setResumeText}
            error={resumeError}
            hint={
              <FieldHint
                text={t.resume.hint}
                length={resumeText.trim().length}
                max={TEXT_LIMITS.resumeChars}
                format={format}
              />
            }
            textRef={resumeRef}
            uploadRef={uploadRef}
            upload={upload}
            onFile={(file) => void readFile(file)}
            onReject={(message) => setUpload({ status: "failed", message })}
            onFocus={warmChecker}
            t={t}
            format={format}
          />
          <JobPostCard
            mode={jobMode}
            onModeChange={changeJobMode}
            text={jobText}
            onTextChange={setJobText}
            error={jobError}
            hint={
              <FieldHint
                text={t.post.hint}
                length={jobText.trim().length}
                max={TEXT_LIMITS.jobPostChars}
                format={format}
              />
            }
            textRef={jobRef}
            linkRef={linkRef}
            reader={reader}
            onFocus={warmChecker}
            onShowText={showPost}
            onPasteLink={(pasted) => {
              openPost("link");
              readPastedLink(pasted);
            }}
            t={t}
          />
        </TwoInputs>

        {result ? (
          <div
            ref={resultRef}
            role="region"
            aria-label={
              result.score
                ? scoreLabel(result.score, t, format)
                : matchHeadline(result.check, t, format)
            }
            tabIndex={-1}
            className="flex scroll-mt-23 flex-col gap-4 outline-hidden max-sm:scroll-mt-18"
          >
            {result.score ? (
              // Out of date, Otto says that in the same place, so the result under it stays where it is.
              <OttoNote
                live={stale}
                message={
                  stale ? (
                    <StaleWords text={t.stale.text} again={t.stale.again} form={formId} />
                  ) : (
                    matchOtto(result.check, t, format)
                  )
                }
              />
            ) : null}
            <MatchResult
              check={result.check}
              score={result.score}
              onPastePost={showPost}
              t={t}
              format={format}
            />
          </div>
        ) : (
          <MatchExample example={example} t={t} format={format} />
        )}
      </div>
    </MessagesContext>
  );
}
