"use client";

import { Copy, Download, Ellipsis, FileBraces, PenLine, Target, Trash2 } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { openFeaturePrompt } from "@/features/account/components/upgrade-prompt";
import { OttoCheer } from "@/components/mascot/otto-cheer";
import { openLineOnArrival } from "@/features/tailor/components/jump";
import { Menu, type MenuEntry } from "@/components/ui/menu";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { copyLetter } from "@/features/applications/lib/thread";
import { downloadJsonResume } from "@/features/resume/lib/jsonresume/download";
import { lintResume } from "@/features/resume/lib/lint/bullets";
import { firstWeakLine } from "@/features/resume/lib/lint/weak-lines";
import { resumeTitle, titleKey } from "@/features/resume/lib/ops";
import type { Resume } from "@/features/resume/lib/schema";
import { cn } from "@/lib/utils";
import { useStudioStore } from "@/features/resume/lib/store/resume-store";
import { MarkApplied, useJustApplied } from "@/features/applications/components/mark-applied";
import { formatDay, relativeTime, type DashboardMessages } from "./i18n";
import { cardId } from "./library";
import { nextFix, type NextFix } from "./library/next-fix";
import { ownPage, ResumeThumbnail } from "./resume-thumbnail";
import { TEXT_BUTTON } from "./text-link";
import type { StudioActions } from "./use-studio-actions";
import { useTailorLocked } from "./use-tailor-locked";

export type CardActions = {
  studio: StudioActions;
  rename: (resume: Resume) => void;
  duplicate: (resume: Resume) => void;
  remove: (resume: Resume) => void;
};

export type ResumeCardProps = {
  resume: Resume;
  // Its tailored versions, listed under it.
  versions: readonly Resume[];
  now: number;
  actions: CardActions;
  onShowBase: (id: string) => void;
  // The resume a lone tailored version was made from, when that one isn't on the page right now.
  base: Resume | null;
};

// Past this many, the rest wait behind one button.
const VERSIONS = 3;

// A resume's page stands in a file of its kind's colour, as in the page's drawing, and its tag matches.
const FILES: Record<Resume["source"], { folder: string; tag: string }> = {
  import: {
    folder: "bg-(--paint-sky)",
    tag: "bg-(--paint-blue-soft) text-(--paint-blue-ink)",
  },
  scratch: {
    folder: "bg-(--paint-iris)",
    tag: "bg-(--paint-iris-soft) text-(--paint-iris-ink)",
  },
  tailored: {
    folder: "bg-(--paint-coral)",
    tag: "bg-(--paint-coral-soft) text-(--paint-coral-ink)",
  },
  sample: {
    folder: "bg-(--paint-pink)",
    tag: "bg-(--paint-pink-soft) text-(--paint-pink-ink)",
  },
};
const TONES: Record<NextFix["tone"], string> = {
  fix: "before:bg-(--paint-coral)",
  check: "before:bg-(--paint-iris)",
  good: "before:bg-(--paint-blue)",
  empty: "before:bg-(--paint-sky)",
};
const TAG = "rounded-full px-2.5 py-0.5 text-[13px] leading-5 font-medium whitespace-nowrap";
const WHEN = "text-[14px] leading-normal wrap-anywhere text-(--ink-3)";
const KEY =
  "inline-flex h-10.5 items-center justify-center gap-2 rounded-full px-[17px] text-[14.5px] font-medium whitespace-nowrap text-(--ink) inset-ring inset-ring-(--line-2) hover:inset-ring-(--ink) pointer-coarse:h-11";
const WIDE_KEY = `${KEY} max-[760px]:flex-[1_0_auto]`;
const QUIET =
  "h-10.5 rounded-full px-2.5 text-[14.5px] text-(--ink-2) hover:text-(--ink) hover:underline hover:underline-offset-4 pointer-coarse:h-11";

const FULL_DATE = { dateStyle: "medium", timeStyle: "short" } as const;

function Edited({ resume, now }: { resume: Resume; now: number }) {
  const { card } = useMessages("dashboard");
  const format = useFormat();
  const at = resume.updatedAt;
  const known = Number.isFinite(at)
    ? { dateTime: new Date(at).toISOString(), title: format.date(at, FULL_DATE) }
    : {};
  return (
    <time {...known}>
      {fmt(card.edited, { time: relativeTime(format, card.justNow, at, now) })}
    </time>
  );
}

// The job a version was made for, or the kind of work a resume is about.
export function roleOf(resume: Resume, { card }: DashboardMessages): string | null {
  const { tailor } = resume;
  if (tailor) {
    const [role, company] = [tailor.jobTitle.trim(), tailor.company.trim()];
    if (role && company) return fmt(card.roleAt, { role, company });
    return role || company || null;
  }
  return resume.basics.headline.trim() || resume.experience[0]?.title.trim() || null;
}

// The person's name, when the title doesn't already say it.
function personOf(resume: Resume, title: string): string | null {
  const name = resume.basics.name.trim();
  return name && titleKey(name) !== titleKey(title) ? name : null;
}

// What to fix first, and the button's way there: the line in the editor, or the file's checks.
export function useNextFix(resume: Resume, studio: StudioActions): NextFix & { go: () => void } {
  const t = useMessages("dashboard");
  const format = useFormat();
  const report = useStudioStore((state) => state.reports[resume.id]);
  const fix = useMemo(
    () => nextFix({ blank: ownPage(resume).blank, report, lint: lintResume(resume) }, t, format),
    [resume, report, t, format],
  );
  return {
    ...fix,
    go: () => {
      const line = fix.cta?.to === "line" ? firstWeakLine(resume) : null;
      if (line) openLineOnArrival(line);
      studio.open(resume.id, fix.cta?.to === "file" ? "review" : "fix");
    },
  };
}

function FixLine({ resume, studio }: { resume: Resume; studio: StudioActions }) {
  const fix = useNextFix(resume, studio);
  return (
    <p className="mt-4 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[15px] leading-normal wrap-anywhere">
      <span
        className={cn(
          "relative pl-[18px] font-medium text-(--ink) before:absolute before:top-1/2 before:left-0 before:size-[9px] before:-translate-y-1/2 before:rounded-full",
          TONES[fix.tone],
        )}
      >
        {fix.label}
      </span>
      {fix.cta ? (
        <button type="button" className={TEXT_BUTTON} onClick={fix.go}>
          {fix.cta.label}
        </button>
      ) : null}
    </p>
  );
}

export function ResumeCard({ resume, versions, now, actions, onShowBase, base }: ResumeCardProps) {
  const t = useMessages("dashboard");
  const { card } = t;
  const format = useFormat();
  const titleId = useId();
  const [all, setAll] = useState(false);
  const justApplied = useJustApplied(resume.id);
  // Free only, never while the plan loads: tailoring opens the plans before any work.
  const tailorLocked = useTailorLocked();
  const title = resumeTitle(resume);
  const role = roleOf(resume, t);
  const lines = [personOf(resume, title), role && titleKey(role) !== titleKey(title) ? role : null];
  const { studio } = actions;
  const file = FILES[resume.source];
  // An empty page can only be filled in: there's nothing to tailor or download yet.
  const blank = useMemo(() => ownPage(resume).blank, [resume]);
  const open = () => studio.open(resume.id, "fix");
  const tailor = () =>
    tailorLocked ? openFeaturePrompt("tailor") : studio.open(resume.id, "tailor");

  return (
    <article
      aria-labelledby={titleId}
      className="grid grid-cols-[272px_minmax(0,1fr)] overflow-hidden rounded-[20px]! bg-white shadow-line max-[760px]:grid-cols-1"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        className="group relative min-h-[262px] overflow-hidden border-r border-(--line) bg-(--page) max-[760px]:min-h-[190px] max-[760px]:border-r-0 max-[760px]:border-b"
        onClick={open}
      >
        <span
          className={cn(
            "absolute inset-x-[22px] top-[38px] -bottom-3 rounded-tr-xl before:absolute before:bottom-full before:left-0 before:h-[13px] before:w-21 before:rounded-t-lg before:bg-inherit",
            file.folder,
          )}
        />
        <ResumeThumbnail
          resume={resume}
          className="absolute inset-x-8 top-13 w-auto rounded-[3px] shadow-[0_0_0_1px_rgb(17_17_17/0.1)] [transition:translate_0.2s_ease-out] motion-safe:group-hover:-translate-y-1.5"
        />
        {justApplied ? <OttoCheer className="absolute right-2 -bottom-1" /> : null}
      </button>
      <div className="flex min-w-0 flex-col px-[26px] pt-6 pb-[22px] max-[760px]:px-[18px] max-[760px]:pt-[18px] max-[760px]:pb-3.5">
        <div className="mb-1 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <h3
            id={titleId}
            className="text-[20px] leading-[1.3] font-semibold tracking-[-0.015em] wrap-anywhere text-(--ink)"
          >
            {title}
          </h3>
          <span className={cn(TAG, file.tag)}>{t.library.sources[resume.source]}</span>
          {copyLetter(resume) ? (
            <span className={cn(TAG, file.tag)}>{card.coverLetter}</span>
          ) : null}
        </div>
        {lines.map((line) =>
          line ? (
            <p key={line} className="text-[15px] leading-normal wrap-anywhere text-(--ink-2)">
              {line}
            </p>
          ) : null,
        )}
        <p className={WHEN}>
          <Edited resume={resume} now={now} />
        </p>
        {base ? (
          <p className={WHEN}>
            {card.madeFrom}{" "}
            <button type="button" className={TEXT_BUTTON} onClick={() => onShowBase(base.id)}>
              {resumeTitle(base)}
            </button>
          </p>
        ) : null}
        <FixLine resume={resume} studio={studio} />
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
          <button
            type="button"
            className={cn(
              KEY,
              "bg-neutral-950 px-6 text-white inset-ring-0 hover:bg-neutral-800 max-[760px]:flex-[1_0_100%]",
            )}
            onClick={open}
            aria-describedby={titleId}
            data-card-open=""
          >
            {card.open}
          </button>
          {resume.tailor ? (
            <Applied
              resume={resume}
              describedBy={titleId}
              className="max-[760px]:[&>button]:flex-[1_0_auto]"
            />
          ) : blank ? null : (
            <button type="button" className={WIDE_KEY} onClick={tailor} aria-describedby={titleId}>
              <Target aria-hidden className="size-4 shrink-0" />
              {card.tailor}
            </button>
          )}
          {blank ? null : (
            <button
              type="button"
              className={WIDE_KEY}
              onClick={() => studio.open(resume.id, "download")}
              aria-describedby={titleId}
            >
              <Download aria-hidden className="size-4 shrink-0" />
              {card.download}
            </button>
          )}
          <span className="ml-auto inline-flex items-center gap-0.5 max-[760px]:ml-0 max-[760px]:w-full">
            <button
              type="button"
              className={`${QUIET} max-[760px]:-ml-2.5`}
              onClick={() => actions.rename(resume)}
              aria-describedby={titleId}
            >
              {card.rename}
            </button>
            <button
              type="button"
              className={QUIET}
              onClick={() => actions.duplicate(resume)}
              aria-describedby={titleId}
            >
              {card.duplicate}
            </button>
            <More
              title={title}
              items={[
                {
                  label: card.exportJson,
                  icon: FileBraces,
                  onSelect: () => downloadJsonResume(resume),
                },
                {
                  label: card.delete,
                  icon: Trash2,
                  tone: "danger",
                  onSelect: () => actions.remove(resume),
                },
              ]}
            />
          </span>
        </div>
      </div>
      {versions.length > 0 ? (
        <section
          className="col-span-full border-t border-(--line) px-[26px] pt-4 pb-2.5 max-[760px]:px-[18px] max-[760px]:pt-3.5 max-[760px]:pb-2"
          aria-label={`${card.tailoredList}: ${title}`}
        >
          <h4 className="text-[14px] font-medium text-(--ink-2)">{card.tailoredList}</h4>
          <ul>
            {(all ? versions : versions.slice(0, VERSIONS)).map((version) => (
              <Version key={version.id} resume={version} now={now} actions={actions} />
            ))}
          </ul>
          {!all && versions.length > VERSIONS ? (
            <button
              type="button"
              className={cn(TEXT_BUTTON, "mt-1 mb-2 min-h-10 pointer-coarse:min-h-10")}
              onClick={() => setAll(true)}
            >
              {fmt(card.showAll, { count: format.number(versions.length) })}
            </button>
          ) : null}
        </section>
      ) : null}
    </article>
  );
}

function Version({ resume, now, actions }: { resume: Resume; now: number; actions: CardActions }) {
  const t = useMessages("dashboard");
  const { card } = t;
  const titleId = useId();
  const title = resumeTitle(resume);
  // The studio names a version by its job, so the job is said once unless it was renamed.
  const job = roleOf(resume, t);
  return (
    <li
      id={cardId(resume.id)}
      className="flex min-h-16.5 scroll-mt-23 items-center gap-5 py-2.5 not-first:border-t not-first:border-(--line) max-[760px]:flex-col max-[760px]:items-stretch max-[760px]:gap-1.5 max-[760px]:py-3.5"
    >
      <span className="relative grid min-w-0 flex-1 pl-5 before:absolute before:top-[7px] before:left-0 before:size-[9px] before:rounded-full before:bg-(--paint-coral)">
        <b
          id={titleId}
          className="text-[15.5px] leading-[1.4] font-semibold wrap-anywhere text-(--ink)"
        >
          {title}
        </b>
        <span className="flex flex-wrap gap-x-3.5 text-[14px] leading-normal text-(--ink-2)">
          {job && titleKey(job) !== titleKey(title) ? <span>{job}</span> : null}
          <Edited resume={resume} now={now} />
        </span>
      </span>
      <span className="flex items-center gap-1.5 max-[760px]:pl-5">
        <Applied resume={resume} describedBy={titleId} />
        <button
          type="button"
          className={KEY}
          onClick={() => actions.studio.open(resume.id, "fix")}
          aria-describedby={titleId}
          data-card-open=""
        >
          {card.open}
        </button>
        <More
          title={title}
          items={[
            {
              label: card.download,
              icon: Download,
              onSelect: () => actions.studio.open(resume.id, "download"),
            },
            { label: card.rename, icon: PenLine, onSelect: () => actions.rename(resume) },
            { label: card.duplicate, icon: Copy, onSelect: () => actions.duplicate(resume) },
            {
              label: card.exportJson,
              icon: FileBraces,
              onSelect: () => downloadJsonResume(resume),
            },
            "separator",
            {
              label: card.delete,
              icon: Trash2,
              tone: "danger",
              onSelect: () => actions.remove(resume),
            },
          ]}
        />
      </span>
    </li>
  );
}

// The shared button, drawn as the card's own keys.
function Applied({
  resume,
  describedBy,
  className,
}: {
  resume: Resume;
  describedBy: string;
  className?: string;
}) {
  const format = useFormat();
  const shared = useMessages("jobsShared");
  const { statuses } = useMessages("applications");
  const copy = useMemo(
    () => ({
      words: shared.applied,
      statuses,
      day: (timestamp: number) => formatDay(format, timestamp, timestamp),
    }),
    [shared, statuses, format],
  );
  return (
    <span
      className={cn(
        "contents [&>button]:h-10.5 [&>button]:gap-2 [&>button]:px-[17px] [&>button]:text-[14.5px] [&>button]:[box-shadow:inset_0_0_0_1px_var(--line-2)]! [&>button]:hover:[box-shadow:inset_0_0_0_1px_var(--ink)]! pointer-coarse:[&>button]:h-11",
        className,
      )}
    >
      <MarkApplied resume={resume} describedBy={describedBy} copy={copy} />
    </span>
  );
}

function More({ title, items }: { title: string; items: readonly MenuEntry[] }) {
  const { card } = useMessages("dashboard");
  return (
    <Menu
      label={fmt(card.actionsFor, { title })}
      align="end"
      triggerLabel={fmt(card.moreActionsFor, { title })}
      triggerClassName="grid size-10.5 place-items-center rounded-full text-(--ink-2) hover:bg-(--page) hover:text-(--ink) aria-expanded:bg-(--page) aria-expanded:text-(--ink) max-[760px]:ml-auto pointer-coarse:size-11"
      trigger={<Ellipsis aria-hidden className="size-[18px]" />}
      items={items}
    />
  );
}
