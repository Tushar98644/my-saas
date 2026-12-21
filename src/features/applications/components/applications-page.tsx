"use client";

import { Columns3, List, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { errorMessage } from "@/features/account/components/errors";
import {
  roomForApplication,
  useProTools,
  useTryProLabel,
} from "@/features/account/components/pro-tools";
import { openUpgradePrompt } from "@/features/account/components/upgrade-prompt";
import { useOtto } from "@/components/mascot/use-otto";
import { ROUTES } from "@/components/site/routes";
import { CONNECT_PATH } from "@/features/extension/lib/links";
import { CHROME_STORE_URL } from "@/features/extension/lib/store";
import { OttoNote } from "@/components/mascot/otto-note";
import { useNow } from "@/features/studio/components/use-now";
import { applicationLimit } from "@/config/plans";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClasses } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { undoToast } from "@/components/ui/undo-toast";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { Application } from "@/features/applications/lib/schema";
import { tally, type VersionInfo } from "@/features/applications/lib/stats";
import type { ApplicationStatus } from "@/features/applications/lib/status";
import { browserStorage } from "@/lib/browser-storage";
import { resumeTitle } from "@/features/resume/lib/ops";
import { useResumeList } from "@/features/resume/lib/store/resume-store";
import { useJobFacts } from "@/features/jobs/components/use-job-facts";
import { PAINT, TAG } from "@/features/dashboard/components/paint";
import { cn } from "@/lib/utils";
import { LazyApplicationDialog } from "./lazy-application-dialog";
import type { ApplicationDialogTarget } from "./application-dialog";
import { ApplicationFilters } from "./application-filters";
import { ApplicationRow } from "./application-row";
import { sentLine } from "./copy";
import { ApplicationsBoard } from "./board/applications-board";
import {
  needsAction,
  readView,
  toApplyItems,
  writeView,
  type BoardColumn,
  type BoardView,
} from "./board/board";
import { stagePaint } from "./board/stage-paint";
import { useBoardExtras } from "./board/use-board-extras";
import {
  changeApplication,
  commitDelete,
  hideApplication,
  restoreApplication,
  useApplications,
} from "./use-applications";
import {
  applicationAnchor,
  filterApplications,
  filterCounts,
  type ApplicationFilter,
} from "./view";

const PAGE_ROWS = 50;
const ANCHOR_PREFIX = applicationAnchor("");

// Views draw only after the list loads in the browser, so the server's "board" needn't match.
// An address that names a stage opens the board on it.
function initialView(linked: string | null, stage: BoardColumn | undefined): BoardView {
  if (typeof window === "undefined") return "board";
  if (linked) return "list";
  return stage ? "board" : readView(browserStorage());
}

function linkedApplicationId(): string | null {
  if (typeof window === "undefined") return null;
  const hash = decodeURIComponent(window.location.hash.slice(1));
  return hash.startsWith(ANCHOR_PREFIX) ? hash.slice(ANCHOR_PREFIX.length) : null;
}

export function ApplicationsPage({ stage }: { stage?: BoardColumn } = {}) {
  const t = useMessages("applications");
  const format = useFormat();
  const now = useNow();
  const resumes = useResumeList();
  const { status, items, retry } = useApplications();
  const [filter, setFilter] = useState<ApplicationFilter>("all");
  const [rows, setRows] = useState(PAGE_ROWS);
  const [linked] = useState(linkedApplicationId);
  const [view, setView] = useState<BoardView>(() => initialView(linked, stage));
  const extras = useBoardExtras();
  const pro = useProTools();
  const [dialog, setDialog] = useState<ApplicationDialogTarget | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const opened = useRef(0);
  const full = pro === false && items.length >= applicationLimit("free");
  const tryPro = useTryProLabel();
  const otto = useOtto();

  const versions = useMemo(
    () =>
      new Map<string, VersionInfo>(
        resumes.map((resume) => [
          resume.id,
          { title: resumeTitle(resume), tailored: resume.tailor !== null },
        ]),
      ),
    [resumes],
  );
  const counts = useMemo(() => filterCounts(items), [items]);
  const shown = useMemo(() => filterApplications(items, filter), [items, filter]);
  const totals = useMemo(() => tally(items), [items]);
  const toApply = useMemo(
    () => toApplyItems(extras.savedJobs, resumes, items, extras.savedPosts),
    [extras.savedJobs, resumes, items, extras.savedPosts],
  );
  const waiting = toApply.length;
  const due = items.filter((application) =>
    needsAction({ kind: "application", key: application.id, application, copy: null }, now),
  ).length;
  const { logoOf } = useJobFacts([], view === "list" ? items.map(({ company }) => company) : []);

  const linkedIndex = linked ? shown.findIndex((application) => application.id === linked) : -1;
  const visibleRows = Math.max(rows, linkedIndex + 1);

  useEffect(() => {
    if (status !== "ready" || !linked) return;
    const row = document.getElementById(applicationAnchor(linked));
    if (!row) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollIntoView({ block: "center", behavior: smooth ? "smooth" : "auto" });
    row.querySelector<HTMLElement>("[aria-haspopup=menu]")?.focus({ preventScroll: true });
  }, [status, linked]);

  function pickView(next: BoardView) {
    setView(next);
    writeView(browserStorage(), next);
  }

  function pickFilter(next: ApplicationFilter) {
    setFilter(next);
    setRows(PAGE_ROWS);
  }

  async function add() {
    if (!(await roomForApplication(items.length))) return;
    opened.current += 1;
    setDialog({ kind: "add", key: opened.current, resumeId: null });
  }

  function edit(application: Application) {
    setDialog({ kind: "edit", application });
  }

  function setStatus(application: Application, next: ApplicationStatus) {
    setAnnouncement(`${application.company}: ${t.statuses[next]}`);
    changeApplication(application, { status: next }).catch((error: unknown) => {
      setAnnouncement("");
      toast({
        title: t.page.cantChange,
        description: errorMessage(error),
        variant: "error",
      });
    });
  }

  function remove(target: Application) {
    hideApplication(target);
    undoToast({
      title: t.page.deleted,
      description: target.company,
      onUndo: () => restoreApplication(target),
      onCommit: (options) => {
        commitDelete(target, options).catch((error: unknown) =>
          toast({
            title: t.page.cantDelete,
            description: errorMessage(error),
            variant: "error",
          }),
        );
      },
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {status === "ready" && (items.length > 0 || waiting > 0) ? (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p className="flex flex-wrap items-center gap-x-3.5 gap-y-2 text-[17px]/7 font-semibold tracking-[-0.01em] text-(--ink) tabular-nums">
            {fmt(t.page.soFar, {
              applications: format.plural(t.count.applications, totals.applications),
              interviews: format.plural(t.count.interviews, totals.interviews),
            })}
            {due > 0 ? (
              <span className={`${TAG} ${PAINT.iris}`}>{format.plural(t.page.due, due)}</span>
            ) : null}
          </p>
          <div className="flex flex-wrap items-center gap-2.5 max-md:w-full max-md:justify-between">
            <ViewToggle view={view} onChange={pickView} />
            <Button onClick={() => void add()}>
              <Plus aria-hidden />
              {t.page.add}
            </Button>
          </div>
        </div>
      ) : null}

      {full ? (
        <OttoNote live={false} message={otto.limit.tool("tracker", false)}>
          <Button onClick={() => openUpgradePrompt("tracker")}>{tryPro}</Button>
        </OttoNote>
      ) : null}

      {status === "loading" || (items.length > 0 && now === 0) ? (
        <LoadingState />
      ) : status === "error" ? (
        <Alert
          variant="error"
          title={t.page.didntLoad}
          action={
            <Button variant="secondary" size="sm" onClick={retry}>
              {t.page.tryAgain}
            </Button>
          }
        >
          {t.page.checkConnection}
        </Alert>
      ) : items.length === 0 && waiting === 0 ? (
        <EmptyState onAdd={() => void add()} />
      ) : (
        <section aria-labelledby="applications-heading" className="flex flex-col gap-4">
          <h2 id="applications-heading" className="sr-only">
            {view === "board" ? t.page.boardHeading : t.page.listHeading}
          </h2>
          <p aria-live="polite" className="sr-only">
            {announcement}
          </p>
          {view === "board" ? (
            <ApplicationsBoard
              applications={items}
              resumes={resumes}
              toApply={toApply}
              writings={extras.writings}
              now={now}
              focus={stage}
              onNeedsDetails={(resumeId) => {
                opened.current += 1;
                setDialog({ kind: "add", key: opened.current, resumeId });
              }}
            />
          ) : (
            <>
              <ApplicationFilters filter={filter} counts={counts} onChange={pickFilter} />
              <div className="rounded-2xl border border-(--line) bg-white">
                {shown.length > 0 ? (
                  <ul className="divide-y divide-(--line) px-5 max-md:px-4 md:grid md:grid-cols-[auto_minmax(0,1fr)_repeat(3,max-content)] md:gap-x-2.5">
                    {shown.slice(0, visibleRows).map((application) => (
                      <ApplicationRow
                        key={application.id}
                        application={application}
                        logo={logoOf(application.company)}
                        sent={sentLine(application, versions, t)}
                        now={now}
                        onStatus={(target, next) => setStatus(target, next)}
                        onEdit={(target) => edit(target)}
                        onDelete={remove}
                      />
                    ))}
                    {shown.length > visibleRows ? (
                      <li className="py-3 md:col-span-full">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setRows(visibleRows + PAGE_ROWS)}
                        >
                          {fmt(t.page.showMore, {
                            count: format.number(Math.min(PAGE_ROWS, shown.length - visibleRows)),
                          })}
                        </Button>
                      </li>
                    ) : null}
                  </ul>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-5 text-[15px] text-(--ink-2)">
                    <p>{t.page.nothingHere}</p>
                    <Button variant="secondary" size="sm" onClick={() => pickFilter("all")}>
                      {t.page.showAll}
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      )}

      <LazyApplicationDialog target={dialog} resumes={resumes} onClose={() => setDialog(null)} />
    </div>
  );
}

const VIEW_OPTIONS = [
  { value: "board", icon: Columns3 },
  { value: "list", icon: List },
] as const;

function ViewToggle({ view, onChange }: { view: BoardView; onChange: (view: BoardView) => void }) {
  const { page } = useMessages("applications");
  return (
    <div
      role="group"
      aria-label={page.view}
      className="flex gap-0.5 rounded-full border border-(--line) bg-white p-1"
    >
      {VIEW_OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={view === option.value}
          onClick={() => onChange(option.value)}
          className="flex h-8 items-center gap-1.75 rounded-full px-3.5 text-[14px] font-medium whitespace-nowrap text-(--ink-2) transition-[background-color,color] hover:text-(--ink) aria-pressed:bg-(--paint-blue-soft) aria-pressed:text-(--paint-blue-ink) max-md:h-11"
        >
          <option.icon aria-hidden className="size-4" />
          {page[option.value]}
        </button>
      ))}
    </div>
  );
}

const PREVIEW = ["to_apply", "applied", "interview", "offer"] as const;

const NOTE_LINK =
  "font-medium whitespace-nowrap text-(--paint-blue-ink) underline decoration-(--paint-sky) underline-offset-3 hover:decoration-current";

// Before the first application: one clear step, and the board it will fill, drawn blank.
function EmptyState({ onAdd }: { onAdd: () => void }) {
  const { page, board } = useMessages("applications");
  return (
    <section aria-labelledby="empty-applications" className="grid gap-9">
      <div className="max-w-[62ch]">
        <h2
          id="empty-applications"
          data-app-title=""
          className="text-[32px]/[1.15] text-(--ink) max-md:text-[27px]"
        >
          {page.emptyTitle}
        </h2>
        <p className="mt-2.5 text-[16.5px]/[1.55] text-(--ink-2)">{page.emptyBody}</p>
        <div className="mt-5.5 flex flex-wrap items-center gap-2.5 max-md:*:min-h-11.5">
          <Link href={ROUTES.dashboardJobs} className={buttonClasses({})}>
            {page.ways.jobsCta}
          </Link>
          <Button variant="secondary" onClick={onAdd}>
            <Plus aria-hidden />
            {page.addFirst}
          </Button>
        </div>
        <p className="mt-5 text-[14.5px]/[1.55] text-(--ink-2)">
          {page.ways.extensionDetail}{" "}
          {CHROME_STORE_URL ? (
            <a href={CHROME_STORE_URL} target="_blank" rel="noreferrer" className={NOTE_LINK}>
              {page.ways.extensionAdd}
            </a>
          ) : (
            <Link href={CONNECT_PATH} className={NOTE_LINK}>
              {page.ways.extensionConnect}
            </Link>
          )}
        </p>
      </div>
      <div className="grid grid-cols-4 gap-3 max-lg:grid-cols-2 max-md:gap-x-3.5 max-md:gap-y-5.5">
        {PREVIEW.map((stage, at) => (
          <div
            key={stage}
            className={`rounded-2xl bg-[color-mix(in_srgb,var(--tag-soft)_52%,var(--page))] p-2 ${stagePaint(stage)}`}
          >
            <h3 className="px-2 pt-1 text-[15px]/5.5 font-semibold text-(--ink)">
              {board.columns[stage]}
            </h3>
            <p className="mx-2 mt-0.5 mb-2.5 min-h-9.5 text-[13.5px]/4.75 text-(--ink-2) max-md:min-h-15.75">
              {board.hints[stage]}
            </p>
            {Array.from({ length: at < 2 ? 2 : 1 }, (_, i) => (
              <div
                key={i}
                aria-hidden
                className={cn(
                  "grid grid-cols-[34px_1fr] gap-x-2.5 gap-y-1.5 rounded-xl bg-white p-3",
                  i > 0 && "mt-2 max-md:hidden",
                )}
              >
                <i className="row-[1/3] size-8.5 rounded-[10px] bg-(--tag-soft)" />
                <i className="h-2 self-end rounded-sm bg-[#e6e7ee]" />
                <i className="h-2 w-3/5 rounded-sm bg-[#e6e7ee]" />
                <i className="col-[1/3] mt-2 h-5 w-[44%] rounded-full bg-(--tag-soft)" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

function LoadingState() {
  const { page } = useMessages("applications");
  return (
    <div aria-busy className="flex flex-col gap-6">
      <span className="sr-only" role="status">
        {page.loading}
      </span>
      <Skeleton aria-hidden className="h-7 w-72 max-w-full" />
      <div aria-hidden className="grid gap-5 md:grid-cols-4">
        {[2, 2, 1, 1].map((cards, at) => (
          <div
            key={at}
            className={at > 0 ? "flex flex-col gap-2.5 max-md:hidden" : "flex flex-col gap-2.5"}
          >
            <Skeleton className="h-7 w-28" />
            {Array.from({ length: cards }, (_, i) => (
              <Skeleton key={i} className="h-40 rounded-2xl border border-border bg-surface" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
