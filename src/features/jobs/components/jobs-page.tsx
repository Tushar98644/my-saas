"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { failToast } from "@/features/account/components/fail-toast";
import { errorMessage } from "@/features/account/components/errors";
import { useProTools } from "@/features/account/components/upgrade/pro-tools";
import { useSessionUserId } from "@/features/account/components/sign-in/session-user";
import {
  saveLookingForChoice,
  useWorkProfile,
} from "@/features/eligibility/components/use-work-profile";
import {
  finishFirstMatches,
  useFirstMatchesVisit,
} from "@/features/onboarding/components/setup/first-matches";
import { JobsWorkPrompt } from "@/features/onboarding/components/setup/jobs-work-prompt";
import { useSetupGuess } from "@/features/onboarding/components/setup/use-account-setup";
import { ROUTES } from "@/components/site/routes";
import { useNow } from "@/features/studio/components/use-now";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { lazyModule, preload, useLazy } from "@/components/ui/lazy";
import { Spinner } from "@/components/ui/spinner";
import { useFormat, useLocale, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import { track } from "@/lib/analytics/client";
import { deviceTimeZone } from "@/features/eligibility/lib/options";
import { countryOfTimeZone } from "@/features/onboarding/lib/guess";
import { cn } from "@/lib/utils";
import type { JobMatchesResponse } from "@/lib/api/types";
import { isProfileStarted } from "@/features/eligibility/lib/profile";
import {
  acceptedPlaces,
  placeFromProfile,
  placeLabel,
  regionNamesFor,
  searchingLine,
} from "@/features/jobs/lib/match/looking-for";
import {
  MAX_JOB_PAGE,
  NO_CHOICE,
  type LookingForChoice,
  type PlaceChoice,
} from "@/features/jobs/lib/types";
import { resumeTitle } from "@/features/resume/lib/ops";
import { jobsWorkPromptShows } from "@/features/onboarding/lib/checklist";
import { useResumeList, useStudioHydrated } from "@/features/resume/lib/store/resume-store";
import { useWithOlder } from "@/features/resume/lib/sync/older-copies";
import { useFirstLoadPending } from "@/features/resume/lib/sync/use-cloud-sync";
import { useApplications } from "@/features/applications/components/use-applications";
import type { JobsMessages } from "@/features/dashboard/components/i18n";
import { jobCards } from "@/features/dashboard/components/page-code";
import { useStudioActions } from "@/features/dashboard/components/use-studio-actions";
import { AppliedAnnouncer, AppliedStrip } from "./applied-question";
import {
  NO_MEMORY,
  NO_PLACE,
  searchedOrNarrowed,
  type FilterMemory,
  type PlaceMove,
  type Point,
} from "./filter-memory";
import {
  FirstMatchesPlace,
  firstPlaceChoice,
  firstPlaceGuess,
  type FirstPlace,
} from "./first-matches-place";
import { JobFiltersBar, LayoutToggle, TEXT_BUTTON, type JobLayout } from "./job-filters";
import { keepLayout, usePreferredLayout } from "./layout-memory";
import { createJobFocus, serverFocus } from "./job-focus";
import { LazyCompanyPanel } from "./lazy-company-panel";
import {
  JOB_PANEL,
  JobsPager,
  LookingForSkeleton,
  LoadingMatches,
  LoadingRows,
  MapSkeleton,
  MoreWithPro,
  NoFilterMatches,
  NoResumeYet,
  OttoLine,
} from "./jobs-page-parts";
import { setPageNumber, usePageNumber } from "./page-number";
import { LookingForCard } from "./looking-for-card";
import type { PlacePick } from "./near-filter";
import { rememberFilters, useFilterMemory } from "./use-filter-memory";
import { useJobActions } from "./use-job-actions";
import { pageFilters } from "./match-request";
import { useJobMatches } from "./use-job-matches";
import { useAppliedPrompts } from "./use-opened-jobs";
import { useLinkedJob } from "./use-linked-job";
import { appliedFor, matchingResumeId, moreWithProCopy, tailoredFor } from "./view";

const matchDeck = lazyModule(() => import("./match-deck"));

preload(jobCards);

// The map and its library load only when someone opens the map.
const JobsMap = dynamic(() => import("./jobs-map"), {
  ssr: false,
  loading: () => <MapSkeleton />,
});

// Otto's line over the matches: how many fit, then how many look strong or are new.
function foundLine(
  { otto }: JobsMessages,
  format: Format,
  matching: number,
  shown: number,
  strong: number,
  newToday: number,
): string {
  const whole = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0);
  const n = whole(matching);
  if (n === 0 || whole(shown) === 0) return otto.foundNone;
  const lead =
    n > whole(shown)
      ? fmt(otto.foundMore, { count: format.number(n), shown: format.number(whole(shown)) })
      : format.plural(otto.foundAll, n);
  const s = whole(strong);
  const fresh = whole(newToday);
  const parts = [
    s > 0 ? format.plural(otto.strong, s) : "",
    fresh > 0 ? format.plural(otto.fresh, fresh) : "",
  ].filter(Boolean);
  return parts.length > 0 ? `${lead} ${parts.join(", ")}.` : lead;
}

export function JobsPage() {
  const t = useMessages("jobs");
  const shared = useMessages("jobsShared");
  const locale = useLocale();
  const regionName = useMemo(() => regionNamesFor(locale), [locale]);
  const format = useFormat();
  const hydrated = useStudioHydrated();
  const resumes = useResumeList();
  const copies = useWithOlder(resumes);
  const actions = useStudioActions();
  const router = useRouter();
  const work = useWorkProfile();
  const userId = useSessionUserId();
  const loadingResumes = useFirstLoadPending(userId);
  const { items: applications, status: applicationsStatus } = useApplications();
  const now = useNow();
  const cards = useLazy(jobCards, true);
  const listRef = useRef<HTMLDivElement>(null);
  const tryPro = useMessages("app").seePro;
  const pro = useProTools();
  const guess = useSetupGuess();

  const memory = useFilterMemory(userId);
  const [picked, setPicked] = useState<JobLayout | null>(null);
  const preferred = usePreferredLayout();
  const layout = picked ?? preferred;
  const deckCode = useLazy(matchDeck, layout === "cards");
  const page = usePageNumber();
  // The person's own location, rounded; it stays in this page and is never stored.
  const [point, setPoint] = useState<Point | null>(null);
  const [company, setCompany] = useState<string | null>(null);
  const [focus] = useState(createJobFocus);
  // Only a picked row redraws the list; hovering one only moves the map's tip.
  const pickedId = useSyncExternalStore(
    focus.subscribe,
    () => focus.get().picked,
    () => serverFocus().picked,
  );

  const resumeId = matchingResumeId(resumes, memory.resumeId);
  const resume = resumes.find((item) => item.id === resumeId) ?? null;
  const profileSettled = work.status !== "unknown" && work.status !== "loading";
  const workProfile = work.status === "ready" ? work.profile : null;
  const profileReady = workProfile !== null && isProfileStarted(workProfile);
  const filters = useMemo(
    () => pageFilters(memory, workProfile, point),
    [memory, workProfile, point],
  );
  const stored = work.status === "ready" ? work.lookingFor : NO_CHOICE;
  const [savingChoice, setSavingChoice] = useState(false);
  // A choice being saved is asked for at once, with the filter that came with it, so the list never flashes empty between the two.
  const [pending, setPending] = useState<LookingForChoice | null>(null);
  const choice = pending ?? stored;
  // "See jobs anywhere" widens the place for this visit only; the saved place stays.
  const [wide, setWide] = useState(false);
  const asked = useMemo(
    () => (wide ? { ...choice, place: "anywhere" as const } : choice),
    [wide, choice],
  );
  const { state, retry, patch, profile, lookingFor, body } = useJobMatches({
    userId,
    resume: profileSettled ? resume : null,
    filters,
    page,
    choice: asked,
    workProfile,
  });
  const savedPlace: PlaceChoice = choice.place ?? placeFromProfile(workProfile);
  const firstVisit = useFirstMatchesVisit(userId);
  const firstPlace = firstPlaceGuess({
    choice,
    savedPlace,
    profile: workProfile,
    guess,
    timeZoneCountry: firstVisit ? countryOfTimeZone(deviceTimeZone()) : null,
  });
  // A place move counts while the Looking for place is still the one it moved to.
  const moved = memory.moved && savedPlace === memory.moved.to ? memory.moved : null;
  const pickedCountry =
    memory.country && savedPlace === `c:${memory.country}` ? memory.country : null;
  const mapBody = useMemoBody(body);
  const data: JobMatchesResponse | null =
    state.status === "ready" ? state.data : state.status === "loading" ? state.previous : null;
  const pages = data
    ? Math.min(MAX_JOB_PAGE, Math.max(1, Math.ceil(data.total / data.pageSize)))
    : 1;
  // An old address can ask for a page past the list's end.
  useEffect(() => {
    if (state.status === "ready" && page > pages) setPageNumber(pages);
  }, [state.status, page, pages]);
  const locked = data?.locked === true;
  const free = pro === false || locked;
  const wider = (!free && state.status === "ready" && state.data.anywhere) || 0;
  const pageJobIds = useMemo(() => data?.jobs.map((job) => job.id) ?? null, [data]);
  const mapJobs = useMemo(
    () =>
      (data?.jobs ?? []).map(({ id, company: name, title, location, remote }) => ({
        id,
        company: name,
        title,
        location,
        remote,
      })),
    [data],
  );
  const labels = useMemo(
    () =>
      new Map(
        (data?.jobs ?? []).map((job) => {
          const copy = tailoredFor(copies, job);
          const applied = appliedFor(applications, job);
          return [job.id, { applied, tailoredTitle: copy ? resumeTitle(copy) : null }] as const;
        }),
      ),
    [data, copies, applications],
  );
  const prompts = useAppliedPrompts({
    userId,
    applications,
    applicationsReady: applicationsStatus === "ready",
    pageJobIds,
    now,
  });
  const {
    busy,
    note,
    tailor,
    tailorById,
    openTailored,
    toggleSave,
    markApplied,
    openJob,
    answerApplied,
  } = useJobActions({ data, resume, copies, applications, userId, patch, actions, free });
  // On a new device the resumes arrive from the cloud after hydration, and the link needs one.
  useLinkedJob("tailor", hydrated && !loadingResumes, (id, from) => void tailorById(id, from));
  // Back from tailoring: the job comes to the top of the cards, or opens on the job board when this page has moved on.
  const [returned, setReturned] = useState<string | null>(null);
  useLinkedJob("job", state.status === "ready", (id) => {
    if (!pageJobIds?.includes(id)) {
      router.replace(`${ROUTES.home}?job=${id}`);
      return;
    }
    setPicked("cards");
    setReturned(id);
  });

  function changeFilters(next: Partial<FilterMemory>) {
    rememberFilters(userId, next);
    setPageNumber(1);
  }

  // A picked country, or a city or state outside the Looking for place, moves that place; removing the pick moves it back.
  function changePlace({ point: nextPoint, ...pick }: PlacePick) {
    const target = pick.country ?? pick.nearCity?.country ?? pick.area?.country ?? null;
    const from = moved ? moved.from : choice.place;
    const home = from ?? placeFromProfile(workProfile);
    const fits = (place: PlaceChoice) => {
      const accepted = acceptedPlaces(place);
      return accepted === null || (target !== null && accepted.includes(target));
    };
    const want: PlaceChoice | null = pick.country ? `c:${pick.country}` : null;
    let place: PlaceChoice | null | undefined;
    let move: PlaceMove | null = moved;
    if (target === null || (want ? want === home : moved !== null && fits(home))) {
      if (moved) [place, move] = [moved.from, null];
    } else if (!(want ? want === savedPlace : fits(savedPlace))) {
      const to = want ?? (`c:${target}` as const);
      [place, move] = [to, { from, to }];
    }
    changeFilters({ ...pick, moved: move });
    setPoint(nextPoint);
    if (place !== undefined && work.status === "ready") void changeLookingFor({ ...choice, place });
  }

  function clearFilters() {
    changeFilters({ ...NO_MEMORY, resumeId: memory.resumeId });
    setPoint(null);
    if (moved && work.status === "ready") void changeLookingFor({ ...choice, place: moved.from });
  }

  function widen(next: boolean) {
    setWide(next);
    setPageNumber(1);
  }

  async function changeLookingFor(next: LookingForChoice) {
    if (work.status !== "ready") return;
    setPageNumber(1);
    setSavingChoice(true);
    setPending(next);
    if (next.place !== choice.place) setWide(false);
    try {
      await saveLookingForChoice(work.userId, next);
    } catch (error) {
      failToast(t.page.cantSave, error);
    } finally {
      setSavingChoice(false);
      setPending(null);
    }
  }

  // The first visit's place line: saved as the Looking for place, and it never shows again.
  function saveFirstPlace(next: FirstPlace) {
    if (!userId) return;
    track("jobs_place_set", {
      changed: next.country !== firstPlace.country || next.remote !== firstPlace.remote,
      remote: next.remote,
    });
    finishFirstMatches(userId);
    const changed = firstPlaceChoice(choice, savedPlace, next);
    if (changed) void changeLookingFor(changed);
  }

  function goTo(next: number) {
    setPageNumber(next, true);
    listRef.current?.scrollIntoView({ block: "start" });
  }

  function changeLayout(next: JobLayout) {
    focus.set({ hover: null, picked: null });
    setPicked(next);
    keepLayout(next);
  }

  // A numbered pin on the map brings its row into view and to the keyboard.
  function pickRow(jobId: string) {
    focus.set({ picked: jobId });
    const title = listRef.current?.querySelector<HTMLElement>(
      `[data-job-id="${CSS.escape(jobId)}"] h3`,
    );
    if (!title) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    title.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
    title.focus({ preventScroll: true });
  }

  if (hydrated && resumes.length === 0) return <NoResumeYet actions={actions} />;

  const filtered = !locked && (searchedOrNarrowed(filters) || pickedCountry !== null);
  let message: string | null = null;
  if (data) {
    if (data.openJobs === 0) message = t.otto.noJobs;
    else if (data.total === 0 && filtered) message = t.otto.filtered;
    else if (data.total === 0 && state.status === "ready" && resume && isBare(resume))
      message = t.otto.noSkills;
    else message = foundLine(t, format, data.matching, data.total, data.strong, data.newToday);
  }
  if (data && locked && data.openJobs > 0) {
    message = foundLine(t, format, data.matching, data.jobs.length, 0, 0);
  }
  // A new choice, filter or page keeps the last list up while it loads, so Otto says what it's reading.
  const refreshing = state.status === "loading" && data !== null;
  const checking = state.status === "ready" && state.checking;
  const occupation =
    data?.lookingFor?.title === lookingFor?.title ? (data?.occupation?.name ?? null) : null;
  if (refreshing && lookingFor)
    message = searchingLine(lookingFor, occupation, choice.role !== null, shared);
  const askingIds = new Set(prompts.onCard.map((entry) => entry.jobId));
  const openingOffPage =
    busy?.action === "tailor" && !(data?.jobs.some((job) => job.id === busy.id) ?? false);

  const waiting = !data && state.status !== "error";
  const homeName = placeLabel(savedPlace, shared, regionName);
  // When the place narrows the list a lot, one plain line says so and offers the rest, for this visit.
  const placeHint = locked ? null : wide ? (
    <p role="status" className="text-sm/6 text-muted">
      {t.page.anywhereNow}{" "}
      <button type="button" onClick={() => widen(false)} className={TEXT_BUTTON}>
        {fmt(t.page.backTo, { place: homeName })}
      </button>
    </p>
  ) : data && lookingFor && wider >= Math.max(data.matching * 2, data.matching + 20) ? (
    <p className="text-sm/6 text-muted">
      {fmt(t.page.inPlace, {
        count: format.number(data.matching),
        place: placeLabel(lookingFor.place, shared, regionName),
      })}{" "}
      <button type="button" onClick={() => widen(true)} className={TEXT_BUTTON}>
        {fmt(t.page.seeAnywhere, { count: format.number(wider) })}
      </button>
    </p>
  ) : null;
  // A picked city or state that moved the Looking for place says so, with a way back.
  const movedTo =
    moved &&
    !wide &&
    !pickedCountry &&
    (memory.nearCity || memory.area) &&
    moved.to.startsWith("c:")
      ? moved.to.slice(2)
      : null;
  // Free users get the map too, pinned for just their 5 matches (owner, 2026-12-16).
  const freePins = free ? (data?.pins ?? null) : null;
  const showMap = layout === "map" && (free ? freePins !== null : !locked);
  // Cards: the matches one at a time, to keep or pass each (match-deck.tsx).
  const showDeck = layout === "cards";
  const firstRank = data ? (data.page - 1) * data.pageSize + 1 : 1;
  const lookingForLine =
    lookingFor && profile ? (
      <LookingForCard
        tone="inset"
        placeAsked={Boolean(firstVisit && userId && work.status === "ready" && data)}
        value={lookingFor}
        occupation={
          data?.lookingFor?.title === lookingFor.title ? (data?.occupation ?? null) : null
        }
        choice={asked}
        country={work.status === "ready" ? work.profile.country : ""}
        saving={savingChoice}
        onChange={(next) => {
          // While widened for this visit, picking a place ends it; any other change keeps the saved place.
          if (wide && next.place === "anywhere") {
            void changeLookingFor({ ...next, place: choice.place });
            return;
          }
          setWide(false);
          void changeLookingFor(next);
        }}
        words={shared}
        regionName={regionName}
      />
    ) : null;

  const deckShown = Boolean(
    showDeck && deckCode && userId && data && data.jobs.length > 0 && state.status !== "error",
  );
  // From the first paint on wider screens, so the filters and list keep their place; a phone's wraps too unevenly to hold.
  const toolbar = (
    <div className={cn("flex flex-col gap-3.5", waiting && "max-sm:hidden")}>
      <div className="flex items-start justify-between gap-x-6 gap-y-3 sm:items-center">
        {message || waiting ? (
          <OttoLine message={message} loading={waiting} busy={refreshing || checking} />
        ) : (
          <span />
        )}
        {(pro === true ? !locked : data?.pins !== undefined) ? (
          <LayoutToggle layout={layout} onLayout={changeLayout} />
        ) : null}
      </div>
      {placeHint}
      <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-start lg:justify-between">
        {lookingForLine ?? (waiting ? <LookingForSkeleton /> : null)}
        {locked ? null : (
          <JobFiltersBar
            resumes={resumes}
            resumeId={resumeId}
            onResume={(id) => changeFilters({ resumeId: id })}
            filters={filters}
            onFilters={changeFilters}
            memory={memory}
            point={point}
            country={pickedCountry}
            onPlace={changePlace}
            countries={work.status === "ready"}
            movedTo={movedTo}
            onUndoMove={() => changePlace({ ...NO_PLACE, point: null })}
            onClear={clearFilters}
            onRemote={
              work.status === "ready"
                ? (remote) => void changeLookingFor({ ...choice, remote })
                : null
            }
            profileReady={profileReady}
          />
        )}
      </div>
    </div>
  );

  const rows =
    !data || !cards || (showDeck && !deckCode) ? (
      data ? (
        <LoadingRows />
      ) : (
        <LoadingMatches />
      )
    ) : showDeck && deckCode && userId && data.jobs.length > 0 ? (
      <deckCode.MatchDeck
        jobs={data.jobs}
        now={now}
        free={free}
        userId={userId}
        labels={labels}
        returned={returned}
        tailoringId={busy?.action === "tailor" ? busy.id : null}
        loggingId={busy?.action === "apply" ? busy.id : null}
        morePages={!locked && data.page < pages}
        hidden={free ? Math.max(0, data.matching - data.jobs.length) : 0}
        learned={data.learned}
        onNext={() => goTo(data.page + 1)}
        onSave={toggleSave}
        onPass={(target, reason) => note(target, "not_fit", { reason })}
        onTailor={(target) => void tailor(target)}
        onOpenTailored={openTailored}
        onMarkApplied={(target) => void markApplied(target)}
        onOpen={openJob}
        onPick={(target) => note(target, "save")}
      />
    ) : data.jobs.length === 0 ? (
      filtered ? (
        <NoFilterMatches onClear={clearFilters} />
      ) : null
    ) : (
      <>
        <h2 className="sr-only">{t.page.matchesTab}</h2>
        <ul
          aria-busy={state.status === "loading"}
          className={cn(
            "flex flex-col divide-y divide-border motion-safe:transition-opacity",
            refreshing && "pointer-events-none opacity-50",
          )}
        >
          {data.jobs.map((job, index) => {
            const label = labels.get(job.id);
            return (
              <cards.JobCard
                key={job.id}
                index={index}
                job={job}
                now={now}
                applied={label?.applied ?? null}
                tailoredTitle={label?.tailoredTitle ?? null}
                logging={busy?.id === job.id && busy.action === "apply"}
                tailoring={busy?.id === job.id && busy.action === "tailor"}
                free={free}
                onTailor={(target) => void tailor(target)}
                onOpenTailored={openTailored}
                onToggleSave={toggleSave}
                onMarkApplied={(target) => void markApplied(target)}
                onOpen={openJob}
                onCompany={free ? undefined : (target) => setCompany(target.company)}
                asking={askingIds.has(job.id)}
                onAnswer={(target, answer) => void answerApplied(target, answer)}
                onNotFit={(target, reason) => note(target, "not_fit", { reason })}
                onHover={showMap ? (target) => focus.set({ hover: target?.id ?? null }) : undefined}
                onPick={showMap ? (target) => focus.set({ picked: target.id }) : undefined}
                selected={showMap && pickedId === job.id}
              />
            );
          })}
        </ul>
      </>
    );

  return (
    <div className="flex flex-col gap-6">
      {toolbar}

      {firstVisit && userId && work.status === "ready" && data ? (
        <FirstMatchesPlace
          key={`${firstPlace.country}:${String(firstPlace.remote)}`}
          initial={firstPlace}
          saving={savingChoice}
          words={t.firstRun}
          card={shared.card}
          onSave={saveFirstPlace}
          onLater={() => finishFirstMatches(userId)}
        />
      ) : null}

      {work.status === "ready" && pro === true && data && !locked ? (
        <JobsWorkPrompt
          due={jobsWorkPromptShows({ pro, locked, profile: work.profile, guess })}
          userId={work.userId}
          profile={work.profile}
          saved={work.updatedAt !== null}
        />
      ) : null}

      {/* The home page's Jobs map pane: the ranked list in one panel, the map held beside it on wide screens. */}
      <div
        className={cn(
          "flex flex-col gap-4",
          showMap &&
            "xl:grid xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] xl:items-start xl:gap-6 min-[100rem]:grid-cols-[36rem_minmax(0,1fr)]",
        )}
      >
        <div
          ref={listRef}
          tabIndex={-1}
          className="flex min-w-0 scroll-mt-24 flex-col gap-4 outline-none"
        >
          {openingOffPage ? (
            <p
              role="status"
              className="flex items-center gap-2 rounded-2xl border border-border bg-surface px-4 py-3 text-sm/6 text-muted sm:px-6"
            >
              <Spinner />
              {t.page.openingInTailor}
            </p>
          ) : null}
          <AppliedAnnouncer onCard={prompts.onCard} offPage={prompts.offPage} />
          <AppliedStrip
            jobs={prompts.offPage}
            loggingId={busy?.action === "apply" ? busy.id : null}
            onAnswer={(job, answer) =>
              void answerApplied(
                { id: job.jobId, company: job.company, title: job.title, url: job.url },
                answer,
              )
            }
            focusAfter={listRef}
          />
          <p aria-live="polite" className="sr-only">
            {state.status === "loading"
              ? t.page.loading
              : data
                ? fmt(t.page.shown, {
                    shown: format.number(data.jobs.length),
                    total: format.number(data.total),
                    page: format.number(data.page),
                    pages: format.number(pages),
                  })
                : ""}
          </p>

          {deckShown ? (
            rows
          ) : (
            <>
              {state.status === "error" ? (
                <Alert
                  variant="error"
                  title={t.page.didntLoad}
                  action={
                    <Button variant="secondary" size="sm" onClick={retry}>
                      {t.page.tryAgain}
                    </Button>
                  }
                >
                  {errorMessage(state.error)}
                </Alert>
              ) : rows ? (
                <div className={cn(JOB_PANEL, showMap && "max-xl:hidden")}>{rows}</div>
              ) : null}
            </>
          )}

          {data && locked && data.openJobs > 0 ? (
            <MoreWithPro
              copy={moreWithProCopy(data.jobs.length, data.matching, data.openJobs, t, format)}
              tryPro={tryPro}
            />
          ) : null}

          {data && pages > 1 && !locked && !showDeck ? (
            <JobsPager
              page={page}
              pages={pages}
              onGo={goTo}
              className={showMap ? "max-xl:hidden" : undefined}
            />
          ) : null}
        </div>

        {showMap && userId ? (
          <JobsMap
            userId={userId}
            body={mapBody}
            onCompany={free ? undefined : setCompany}
            pins={freePins ?? undefined}
            jobs={mapJobs}
            firstRank={firstRank}
            focus={focus}
            onPick={pickRow}
          />
        ) : null}
      </div>
      {lookingFor ? (
        <p className="max-w-[80ch] text-[13.5px]/5 text-pretty text-subtle">
          {shared.card.note} {shared.card.credit}
        </p>
      ) : null}
      {free ? null : <LazyCompanyPanel name={company} onClose={() => setCompany(null)} />}
    </div>
  );
}

function isBare(resume: { skills: { items: string[] }[] }): boolean {
  return resume.skills.every((group) => group.items.length === 0);
}

// The map reads the list's own request, without its view and page.
function useMemoBody(body: ReturnType<typeof useJobMatches>["body"]) {
  return useMemo(
    () =>
      body
        ? {
            profile: body.profile,
            filters: body.filters,
            lookingFor: body.lookingFor,
            deviceTimeZone: body.deviceTimeZone,
          }
        : null,
    [body],
  );
}
