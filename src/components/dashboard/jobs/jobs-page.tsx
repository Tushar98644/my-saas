"use client";

import dynamic from "next/dynamic";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { errorMessage } from "@/components/account/errors";
import { useProTools, useTryProLabel } from "@/components/account/pro-tools";
import { openFeaturePrompt } from "@/components/account/upgrade-prompt";
import { useSessionUserId } from "@/components/account/session-user";
import { saveLookingForChoice, useWorkProfile } from "@/components/eligibility/use-work-profile";
import { finishFirstMatches, useFirstMatchesVisit } from "@/components/setup/first-matches";
import { JobsWorkPrompt } from "@/components/setup/jobs-work-prompt";
import { useSetupGuess } from "@/components/setup/use-account-setup";
import { useNow } from "@/components/studio/use-now";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { preload, useLazy } from "@/components/ui/lazy";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { useFormat, useLocale, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import { track } from "@/lib/analytics/client";
import { deviceTimeZone } from "@/lib/eligibility/options";
import { countryOfTimeZone } from "@/lib/setup/guess";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api/client";
import type { JobMatchesResponse, MatchedJob } from "@/lib/api/types";
import { isProfileStarted } from "@/lib/eligibility/profile";
import {
  acceptedPlaces,
  placeFromProfile,
  placeLabel,
  regionNamesFor,
  searchingLine,
} from "@/lib/job-feed/looking-for";
import {
  MAX_JOB_PAGE,
  NO_CHOICE,
  type LookingForChoice,
  type PlaceChoice,
} from "@/lib/job-feed/types";
import { resumeTitle } from "@/lib/resume/ops";
import { jobsWorkPromptShows } from "@/lib/setup/checklist";
import { useResumeList, useStudioHydrated } from "@/lib/store/resume-store";
import { useFirstLoadPending } from "@/lib/sync/use-cloud-sync";
import { useApplications } from "../applications/use-applications";
import type { JobsMessages } from "../i18n";
import { jobCards, jobDeck } from "../page-code";
import { LazyOutreachDialog } from "./lazy-outreach-dialog";
import { useStudioActions } from "../use-studio-actions";
import { AppliedAnnouncer, AppliedStrip } from "./applied-question";
import {
  CLEARED,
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
import { JobAlerts } from "./job-alerts";
import { JobFiltersBar, LayoutToggle, TEXT_BUTTON, type JobLayout } from "./job-filters";
import { keepLayout, usePreferredLayout } from "./layout-memory";
import { createJobFocus, serverFocus } from "./job-focus";
import { JobsArt } from "./jobs-art";
import { LazyCompanyPanel } from "./lazy-company-panel";
import {
  JOB_PANEL,
  JobsHeader,
  JobsPager,
  JobsStatus,
  LookingForSkeleton,
  LoadingRows,
  MapSkeleton,
  MoreWithPro,
  NoFilterMatches,
  NoResumeYet,
  OttoLine,
} from "./jobs-page-parts";
import { LookingForCard } from "./looking-for-card";
import type { PlacePick } from "./near-filter";
import { rememberFilters, useFilterMemory } from "./use-filter-memory";
import { StreakBadge } from "./streak-badge";
import { usePoints } from "./use-points";
import { useJobActions } from "./use-job-actions";
import { pageFilters, useJobMatches, type JobView } from "./use-job-matches";
import { useAppliedPrompts } from "./use-opened-jobs";
import { useTailorLink } from "./use-tailor-link";
import { useWiderCount, WIDER_BELOW, widerWorthIt } from "./use-wider-count";
import { appliedFor, checkedLabel, matchingResumeId, moreWithProCopy, tailoredFor } from "./view";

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
  const actions = useStudioActions();
  const work = useWorkProfile();
  const userId = useSessionUserId();
  const loadingResumes = useFirstLoadPending(userId);
  const { items: applications, status: applicationsStatus } = useApplications();
  const now = useNow();
  const cards = useLazy(jobCards, true);
  const listRef = useRef<HTMLDivElement>(null);
  const tryPro = useTryProLabel();
  const pro = useProTools();
  const guess = useSetupGuess();

  const memory = useFilterMemory(userId);
  const [view, setView] = useState<JobView>("matches");
  const [picked, setPicked] = useState<JobLayout | null>(null);
  const preferred = usePreferredLayout();
  const layout = picked ?? preferred;
  const deckCode = useLazy(jobDeck, layout === "cards");
  const [page, setPage] = useState(1);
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
    view,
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
  const locked = data?.locked === true;
  const free = pro === false || locked;
  const wider = useWiderCount(
    userId,
    body,
    workProfile,
    view === "matches" &&
      !free &&
      !wide &&
      state.status === "ready" &&
      state.data.matching < WIDER_BELOW,
  );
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
          const copy = tailoredFor(resumes, job);
          const applied = appliedFor(applications, job);
          return [job.id, { applied, tailoredTitle: copy ? resumeTitle(copy) : null }] as const;
        }),
      ),
    [data, resumes, applications],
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
  } = useJobActions({ data, view, resume, resumes, applications, userId, patch, actions, free });
  const { points, bump } = usePoints(Boolean(userId));
  const [outreach, setOutreach] = useState<MatchedJob | null>(null);
  // On a new device the resumes arrive from the cloud after hydration, and the link needs one.
  useTailorLink(hydrated && !loadingResumes, (id) => void tailorById(id));

  function changeFilters(next: Partial<FilterMemory>) {
    rememberFilters(userId, next);
    setPage(1);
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
    changeFilters(CLEARED);
    setPoint(null);
    if (moved && work.status === "ready") void changeLookingFor({ ...choice, place: moved.from });
  }

  function widen(next: boolean) {
    setWide(next);
    setPage(1);
  }

  function writeOutreach(job: MatchedJob) {
    if (free) openFeaturePrompt("letter");
    else setOutreach(job);
  }

  async function changeLookingFor(next: LookingForChoice) {
    if (work.status !== "ready") return;
    setPage(1);
    setSavingChoice(true);
    setPending(next);
    if (next.place !== choice.place) setWide(false);
    try {
      await saveLookingForChoice(work.userId, next);
    } catch (error) {
      toast({ title: t.page.cantSave, description: errorMessage(error), variant: "error" });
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
    setPage(next);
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
    else if (view === "saved")
      message =
        data.savedCount > 0 ? format.plural(t.otto.saved, data.savedCount) : t.otto.savedNone;
    else if (data.total === 0 && filtered) message = t.otto.filtered;
    else if (data.total === 0 && state.status === "ready" && resume && isBare(resume))
      message = t.otto.noSkills;
    else message = foundLine(t, format, data.matching, data.total, data.strong, data.newToday);
  }
  if (data && locked && data.openJobs > 0) {
    message = foundLine(t, format, data.matching, data.jobs.length, 0, 0);
  }
  // A new choice, filter or page keeps the last list up while it loads, so Otto says what it's reading.
  const refreshing = state.status === "loading" && data !== null && view === "matches";
  const occupation =
    data?.lookingFor?.title === lookingFor?.title ? (data?.occupation?.name ?? null) : null;
  if (refreshing && lookingFor)
    message = searchingLine(lookingFor, occupation, choice.role !== null, shared);
  const checked = data ? checkedLabel(data.checkedAt, now, t, format) : null;
  const meta = data
    ? [
        fmt(t.page.openJobs, { count: format.number(data.openJobs) }),
        checked ? fmt(t.page.checked, { when: checked }) : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : null;
  const pages = data
    ? Math.min(MAX_JOB_PAGE, Math.max(1, Math.ceil(data.total / data.pageSize)))
    : 1;
  const askingIds = new Set(prompts.onCard.map((entry) => entry.jobId));
  const openingOffPage =
    busy?.action === "tailor" && !(data?.jobs.some((job) => job.id === busy.id) ?? false);

  const waiting = !data && state.status !== "error";
  const homeName = placeLabel(savedPlace, shared, regionName);
  // When the place narrows the list a lot, one plain line says so and offers the rest, for this visit.
  const placeHint =
    view !== "matches" || locked ? null : wide ? (
      <p role="status" className="text-sm/6 text-muted">
        {t.page.anywhereNow}{" "}
        <button type="button" onClick={() => widen(false)} className={TEXT_BUTTON}>
          {fmt(t.page.backTo, { place: homeName })}
        </button>
      </p>
    ) : data && lookingFor && wider !== null && widerWorthIt(data.matching, wider) ? (
      <p className="text-sm/6 text-muted">
        {fmt(t.page.inPlace, {
          count: format.number(data.matching),
          place: placeLabel(lookingFor.place, shared, regionName),
        })}
        <span aria-hidden> · </span>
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
  const showMap = layout === "map" && view === "matches" && (free ? freePins !== null : !locked);
  // Cards: the matches one at a time, a swipe to keep or pass each (job-deck.tsx).
  const showDeck = layout === "cards" && view === "matches";
  const firstRank = data ? (data.page - 1) * data.pageSize + 1 : 1;
  const lookingForLine =
    lookingFor && profile && view === "matches" ? (
      <LookingForCard
        tone="inset"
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

  // Cards: the phone stands alone on the left, and this card, with the filters, sits to its right.
  const deckShown = Boolean(
    showDeck && deckCode && userId && data && data.jobs.length > 0 && state.status !== "error",
  );
  // From the first paint on wider screens, so the filters and list keep their place; a phone's wraps too unevenly to hold.
  const panelTop = (
    <div className={cn("flex gap-5 px-4 py-4 sm:px-5", waiting && "max-sm:hidden")}>
      <div className="flex min-w-0 flex-1 flex-col gap-3.5">
        {message || waiting ? (
          <OttoLine message={message} loading={waiting} busy={refreshing} />
        ) : null}
        {placeHint}
        {lookingForLine ?? (waiting && view === "matches" ? <LookingForSkeleton /> : null)}
        {locked ? null : (
          <JobFiltersBar
            resumes={resumes}
            resumeId={resumeId}
            onResume={(id) => changeFilters({ resumeId: id })}
            view={view}
            onView={(next) => {
              setView(next);
              setPage(1);
            }}
            savedCount={data?.savedCount ?? 0}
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
            alerts={
              pro === true && userId ? (
                <JobAlerts
                  userId={userId}
                  filters={filters}
                  memory={memory}
                  point={point}
                  choice={asked}
                  role={lookingFor?.title ?? null}
                  resumeId={resumeId}
                />
              ) : undefined
            }
            onRemote={
              work.status === "ready"
                ? (remote) => void changeLookingFor({ ...choice, remote })
                : null
            }
            profileReady={profileReady}
          />
        )}
      </div>
      {/* The page's one full-body Otto; beside the map the map is the picture. */}
      {!showMap && !deckShown && (message || waiting) ? (
        <JobsArt className="h-auto min-h-36 w-72 shrink-0 self-start max-lg:hidden" />
      ) : null}
    </div>
  );

  const rows =
    !data || !cards || (showDeck && !deckCode) ? (
      <LoadingRows />
    ) : showDeck && deckCode && userId && data.jobs.length > 0 ? (
      <deckCode.JobDeck
        jobs={data.jobs}
        now={now}
        free={free}
        userId={userId}
        labels={labels}
        tailoringId={busy?.action === "tailor" ? busy.id : null}
        loggingId={busy?.action === "apply" ? busy.id : null}
        morePages={!locked && data.page < pages}
        hidden={free ? Math.max(0, data.matching - data.jobs.length) : 0}
        learned={data.learned}
        onNext={() => goTo(data.page + 1)}
        onSave={toggleSave}
        onPass={(target, reason) => note(target, "not_fit", { reason })}
        onTailor={(target) => {
          if (resume) bump("tailor");
          void tailor(target);
        }}
        onOpenTailored={openTailored}
        onMarkApplied={(target) =>
          void markApplied(target).then((result) => {
            if (result === "logged") bump("applied");
          })
        }
        onOpen={openJob}
        points={points}
        onEarn={bump}
        onPick={(target) => note(target, "save")}
        onLike={(target) => void api.likeJob(target.id).catch(() => undefined)}
        side={<div className={JOB_PANEL}>{panelTop}</div>}
      />
    ) : data.jobs.length === 0 ? (
      filtered && view === "matches" ? (
        <NoFilterMatches onClear={clearFilters} />
      ) : null
    ) : (
      <>
        <h2 className="sr-only">{view === "saved" ? t.page.savedTab : t.page.matchesTab}</h2>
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
                onOutreach={writeOutreach}
                onCompany={free ? undefined : (target) => setCompany(target.company)}
                asking={askingIds.has(job.id)}
                onAnswer={(target, answer) => void answerApplied(target, answer)}
                onNotFit={
                  view === "matches"
                    ? (target, reason) => note(target, "not_fit", { reason })
                    : undefined
                }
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
    // A little wider than other pages, so the Looking for row stays on one line (owner, 2026-12-16).
    <div data-wide className="flex flex-col gap-6 sm:gap-8">
      <JobsHeader
        status={
          <JobsStatus tab={view === "saved" ? t.page.savedTab : t.page.matchesTab} meta={meta} />
        }
        actions={
          <div className="flex items-center gap-3">
            {points ? <StreakBadge days={points.streak} label={t.deck.streak} /> : null}
            {view === "matches" && (pro === true ? !locked : data?.pins !== undefined) ? (
              <LayoutToggle layout={layout} onLayout={changeLayout} />
            ) : null}
          </div>
        }
      />

      {firstVisit && userId && work.status === "ready" && view === "matches" && data ? (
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
          due={
            view === "matches" && jobsWorkPromptShows({ pro, locked, profile: work.profile, guess })
          }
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
              className="flex items-center gap-2 rounded-2xl border border-border bg-surface px-4 py-3 text-sm/6 text-muted shadow-[var(--sh-1)] sm:px-6"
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
            <div className={JOB_PANEL}>
              {panelTop}

              {state.status === "error" ? (
                <div className="px-4 py-4 sm:px-5">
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
                </div>
              ) : rows ? (
                <div className={cn(showMap && "max-xl:hidden")}>{rows}</div>
              ) : null}
            </div>
          )}

          {data && locked && data.openJobs > 0 ? (
            <MoreWithPro
              copy={moreWithProCopy(data.jobs.length, data.matching, data.openJobs, t, format)}
              tryPro={tryPro}
            />
          ) : null}

          {data && pages > 1 && view === "matches" && !locked && !showDeck ? (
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
      {free ? null : <LazyCompanyPanel name={company} onClose={() => setCompany(null)} />}
      {free ? null : (
        <LazyOutreachDialog
          job={outreach}
          resume={outreach ? (tailoredFor(resumes, outreach) ?? resume) : null}
          onClose={() => setOutreach(null)}
        />
      )}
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
