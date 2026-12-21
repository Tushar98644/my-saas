"use client";

import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import dynamic from "next/dynamic";
import { useResumeAfterSignIn } from "@/features/account/components/account-gate";
import { useProTools } from "@/features/account/components/upgrade/pro-tools";
import { useMe } from "@/features/account/components/use-me";
import { EligibilityCard } from "@/features/eligibility/components/eligibility-card";
import { Otto } from "@/components/mascot/otto";
import { OttoWorking } from "@/components/mascot/otto-working";
import { StepHead } from "@/features/studio/components/step-head";
import { preparePdf, printedResume } from "@/features/studio/components/download/pdf-cache";
import { usePageSize } from "@/features/studio/components/download/use-page-size";
import { defaultChoices } from "@/features/tailor/components/apply";
import { JobBar } from "@/features/tailor/components/job/job-bar";
import { JobForm } from "@/features/tailor/components/job/job-form";
import { openingFor, showsFor, type Opening } from "@/features/tailor/components/opening";
import { buildScreener } from "@/features/tailor/components/screener";
import {
  EMPTY_DRAFT,
  flushTailorSession,
  queuedJobVersion,
  queueTailorSession,
  subscribeQueuedJob,
  type TailorDraft,
} from "@/features/tailor/components/session";
import { SkipBar } from "@/features/tailor/components/results/skip-bar";
import { tailorIncluded } from "@/features/tailor/components/tailor-access";
import { TailorResults } from "@/features/tailor/components/results/tailor-results";
import { TailorWait } from "@/features/tailor/components/tailor-wait";
import {
  compareActionKind,
  useTailorRun,
  type ResultPatch,
} from "@/features/tailor/components/use-tailor";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PLANS } from "@/config/plans";
import { useFormat, useLocale, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { Messages } from "@/i18n/messages";
import { TrackView } from "@/lib/analytics/track-view";
import { preloadPdfRenderer } from "@/features/resume/lib/pdf/render";
import type { Resume } from "@/features/resume/lib/schema";
import { useActiveResume, useStudioStore } from "@/features/resume/lib/store/resume-store";
import { cn } from "@/lib/utils";
import { screenerLine } from "@/features/tailor/components/otto";
import { thisPeriodIn } from "@/features/studio/components/usage";

const PRELOAD_DELAY_MS = 2_000;

// Editing the post re-renders the workspace on each keystroke; the results below don't change.
const Results = memo(TailorResults);

// Only Free accounts and signed-out visitors need the word check, so it loads when first shown.
const FreeMatch = dynamic(
  () =>
    import("@/features/tailor/components/results/free-match").then((module) => module.FreeMatch),
  { loading: () => <OttoWorking task="tailor" /> },
);

type Tailor = Messages["studioTailor"];

function useUsageNote(t: Tailor): string | null {
  const { user, me, loading } = useMe();
  const usageWords = useMessages("studio").usage;
  if (loading) return null;
  const signedOut = fmt(t.free.usage, { count: PLANS.free.limits.tailor });
  if (!user) return signedOut;
  const usage = me?.usage?.tailor;
  if (!usage) return null;
  if (usage.limit === 0) return signedOut;
  const left = Math.max(0, usage.limit - usage.used);
  return fmt(t.left, { left, limit: usage.limit, period: thisPeriodIn(usageWords, me?.period) });
}

const noQueue = () => 0;

function TailorWorkspace({ source, opening }: { source: Resume; opening: Opening }) {
  const { queued } = opening;
  const [draft, setDraft] = useState<TailorDraft>(opening.draft);
  const [editingPost, setEditingPost] = useState(false);
  // A job handed over reads and compares itself, so its form stays away unless something needs the person.
  const [arriving, setArriving] = useState(queued !== null && queued.compare !== false);
  // The post a Free account last compared, shown with the free word check instead of a paywall.
  const [freeJob, setFreeJob] = useState<TailorDraft | null>(null);
  const pro = useProTools();
  const { user } = useMe();
  const run = useTailorRun(source, opening);
  const t = useMessages("studioTailor");
  const format = useFormat();
  const usageNote = useUsageNote(t);
  const last = run.last;
  const result = last?.result ?? null;
  const savedChoices = last?.choices ?? null;
  const choices = useMemo(
    () => (result ? (savedChoices ?? defaultChoices(source, result)) : null),
    [source, result, savedChoices],
  );
  const [now] = useState(() => Date.now());
  const lint = useMessages("lint");
  const locale = useLocale();
  const screener = useMemo(
    () =>
      result && choices
        ? buildScreener(source, result, choices, now, { words: t.reasons, lint, locale })
        : null,
    [source, result, choices, now, t, lint, locale],
  );

  useEffect(() => {
    queueTailorSession(draft, run.last);
  }, [draft, run.last]);
  // Leaving the step writes the queued draft at once.
  useEffect(() => flushTailorSession, []);

  const { update } = run;
  const lastId = last?.id ?? null;
  const patchLast = useCallback(
    (patch: ResultPatch) => {
      if (lastId) update(lastId, patch);
    },
    [update, lastId],
  );

  const busy = run.loading || arriving;
  // Once a sign-in shows the plan includes tailoring, the free check makes way for the real one.
  const free = !busy && pro !== true && freeJob && showsFor(freeJob, draft) ? freeJob : null;
  const own = !busy && !free && last && showsFor(last.job, draft) ? last : null;
  const ready = !editingPost && (free !== null || own !== null);
  const form = !busy && !ready;
  // The results wait behind the form while another job is being picked.
  const waiting = form && last && editingPost ? last.job : null;

  let otto: string = t.otto.intro;
  if (run.loading) otto = t.otto.working;
  else if (run.error) otto = run.error;
  else if (run.cancelled) otto = t.otto.cancelled;

  const title = draft.title || own?.result.job.title || "";
  const company = draft.company || own?.result.job.company || "";

  // Another job starts on a clean form; the one just tailored never shows in it.
  function changeJob() {
    setDraft(EMPTY_DRAFT);
    setEditingPost(true);
  }
  async function compare() {
    setEditingPost(false);
    const job = draft;
    if (await tailorIncluded()) {
      setFreeJob(null);
      await run.start(job);
    } else {
      setFreeJob(job);
    }
    setArriving(false);
  }
  // Signing in re-renders the workspace before it resolves, so the compare that follows sees the account.
  const compareNow = useRef(compare);
  useEffect(() => {
    compareNow.current = compare;
  });
  async function signInAndCompare() {
    if (await run.signIn()) void compareNow.current();
  }
  useResumeAfterSignIn(compareActionKind(source.id), () => void compareNow.current());
  const location = draft.posting?.location ?? "";
  const eligibility = useMemo(
    () =>
      ready && draft.text.trim() ? (
        <EligibilityCard location={location} text={draft.text} quiet />
      ) : null,
    [ready, location, draft.text],
  );

  return (
    <div
      className={cn(
        "mx-auto flex w-full flex-col gap-4 sm:gap-5",
        form ? "max-w-3xl" : "max-w-5xl",
      )}
    >
      {form ? null : (
        <JobBar
          title={title}
          company={company}
          jobId={draft.jobId}
          onChange={ready ? changeJob : undefined}
        />
      )}
      {own && ready && screener ? (
        <p aria-live="polite" className="sr-only">
          {screenerLine(t.otto.screener, format, screener.counts.must, screener.counts.nice)}
        </p>
      ) : free && ready ? (
        <p aria-live="polite" className="sr-only">
          {t.free.otto}
        </p>
      ) : busy ? null : (
        <StepHead art="job-match" paint="blue" message={otto} />
      )}
      <Card hidden={!form}>
        <JobForm
          draft={draft}
          onChange={setDraft}
          onSubmit={() => void compare()}
          busy={run.loading}
          note={usageNote}
          queued={queued}
          onPageLink={() => setEditingPost(true)}
          onTrouble={() => setArriving(false)}
          recent
        />
      </Card>
      {waiting ? (
        <Button
          variant="secondary"
          className="self-start"
          onClick={() => {
            setDraft(waiting);
            setEditingPost(false);
          }}
        >
          {t.backToResults}
        </Button>
      ) : null}
      {arriving || run.loading ? (
        <TailorWait startedAt={run.loading ? run.startedAt : null} onCancel={run.cancel} />
      ) : null}
      {free && ready ? (
        <FreeMatch
          source={source}
          jobText={free.text}
          job={{ title: free.title, location: free.posting?.location }}
          onSignIn={user ? undefined : () => void signInAndCompare()}
        />
      ) : own && ready && choices && screener ? (
        <>
          <TrackView
            event="screener_viewed"
            props={{
              must: screener.counts.must.total,
              must_proven: screener.counts.must.proven,
              nice: screener.counts.nice.total,
              nice_proven: screener.counts.nice.proven,
            }}
            once={own.id}
          />
          <Results
            key={own.id}
            source={source}
            saved={own}
            choices={choices}
            screener={screener}
            onPatch={patchLast}
            beforeApply={eligibility}
            left={pro === false ? usageNote : null}
          />
        </>
      ) : null}
      {form ? <SkipBar /> : null}
      {run.dialogs}
    </div>
  );
}

// What it opens on is read once, so the job on it never changes under the person's hands.
function OpenWorkspace({ active, source }: { active: Resume; source: Resume }) {
  const [opening] = useState(() =>
    openingFor(active, source, (id) => useStudioStore.getState().resumes[id] !== undefined),
  );
  return <TailorWorkspace source={source} opening={opening} />;
}

export function TailorStep() {
  const active = useActiveResume();
  const base = useStudioStore((s) =>
    active?.tailor ? (s.resumes[active.tailor.baseResumeId] ?? null) : null,
  );
  const setStep = useStudioStore((s) => s.setStep);
  const pro = useProTools();
  const pageSize = usePageSize();
  const studio = useMessages("studio");
  const t = useMessages("studioTailor");
  // A job handed over while the step shows starts a fresh workspace, which reads it like Jobs does.
  const queueVersion = useSyncExternalStore(subscribeQueuedJob, queuedJobVersion, noQueue);

  useEffect(() => {
    const timer = window.setTimeout(preloadPdfRenderer, PRELOAD_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!active) return;
    let cancel = () => {};
    const timer = window.setTimeout(() => {
      cancel = preparePdf(printedResume(active, pro), pageSize);
    }, PRELOAD_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      cancel();
    };
  }, [active, pro, pageSize]);

  if (!active) {
    return (
      <EmptyState
        illustration={<Otto pose="think" size={120} />}
        title={t.empty}
        description={studio.otto.noResumes}
        action={<Button onClick={() => setStep("upload")}>{studio.uploadResume}</Button>}
      />
    );
  }
  // Tailoring a copy would stack two jobs' changes, so work from the original while it exists.
  const source = base ?? active;
  return <OpenWorkspace key={`${active.id}:${queueVersion}`} active={active} source={source} />;
}
