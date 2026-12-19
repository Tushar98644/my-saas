"use client";

import { Copy, Download, Ellipsis, FileBraces, PenLine, Target, Trash2 } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { openFeaturePrompt } from "@/components/account/upgrade-prompt";
import { OttoCheer } from "@/components/mascot/otto-cheer";
import { openLineOnArrival } from "@/components/studio/tailor/jump";
import { Menu, type MenuEntry } from "@/components/ui/menu";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { copyLetter } from "@/lib/applications/thread";
import { downloadJsonResume } from "@/lib/jsonresume/download";
import { lintResume } from "@/lib/lint/bullets";
import { firstWeakLine } from "@/lib/lint/weak-lines";
import { resumeTitle, titleKey } from "@/lib/resume/ops";
import type { Resume } from "@/lib/resume/schema";
import { useStudioStore } from "@/lib/store/resume-store";
import { MarkApplied, useJustApplied } from "./applications/mark-applied";
import { formatDay, relativeTime, type DashboardMessages } from "./i18n";
import { cardId } from "./library";
import { nextFix, type NextFix } from "./library/next-fix";
import s from "./library/resumes.module.css";
import { ownPage, ResumeThumbnail } from "./resume-thumbnail";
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
    <p className={s.fix}>
      <span className={s.state} data-tone={fix.tone}>
        {fix.label}
      </span>
      {fix.cta ? (
        <button type="button" className={s.go} onClick={fix.go}>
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
  // An empty page can only be filled in: there's nothing to tailor or download yet.
  const blank = useMemo(() => ownPage(resume).blank, [resume]);
  const open = () => studio.open(resume.id, "fix");
  const tailor = () =>
    tailorLocked ? openFeaturePrompt("tailor") : studio.open(resume.id, "tailor");

  return (
    <article aria-labelledby={titleId} className={s.card} data-source={resume.source}>
      <button type="button" tabIndex={-1} aria-hidden className={s.preview} onClick={open}>
        <span className={s.folder} />
        <ResumeThumbnail resume={resume} className={s.sheet} />
        {justApplied ? <OttoCheer className="absolute right-2 -bottom-1" /> : null}
      </button>
      <div className={s.body}>
        <div className={s.name}>
          <h3 id={titleId}>{title}</h3>
          <span className={s.tag} data-source={resume.source}>
            {t.library.sources[resume.source]}
          </span>
          {copyLetter(resume) ? <span className={s.tag}>{card.coverLetter}</span> : null}
        </div>
        {lines.map((line) => (line ? <p key={line}>{line}</p> : null))}
        <p className={s.when}>
          <Edited resume={resume} now={now} />
        </p>
        {base ? (
          <p className={s.when}>
            {card.madeFrom}{" "}
            <button type="button" className={s.go} onClick={() => onShowBase(base.id)}>
              {resumeTitle(base)}
            </button>
          </p>
        ) : null}
        <FixLine resume={resume} studio={studio} />
        <div className={s.actions}>
          <button
            type="button"
            className={s.open}
            onClick={open}
            aria-describedby={titleId}
            data-card-open=""
          >
            {card.open}
          </button>
          {resume.tailor ? (
            <Applied resume={resume} describedBy={titleId} />
          ) : blank ? null : (
            <button type="button" onClick={tailor} aria-describedby={titleId}>
              <Target aria-hidden />
              {card.tailor}
            </button>
          )}
          {blank ? null : (
            <button
              type="button"
              onClick={() => studio.open(resume.id, "download")}
              aria-describedby={titleId}
            >
              <Download aria-hidden />
              {card.download}
            </button>
          )}
          <span className={s.quiet}>
            <button type="button" onClick={() => actions.rename(resume)} aria-describedby={titleId}>
              {card.rename}
            </button>
            <button
              type="button"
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
        <section className={s.versions} aria-label={`${card.tailoredList}: ${title}`}>
          <h4>{card.tailoredList}</h4>
          <ul>
            {(all ? versions : versions.slice(0, VERSIONS)).map((version) => (
              <Version key={version.id} resume={version} now={now} actions={actions} />
            ))}
          </ul>
          {!all && versions.length > VERSIONS ? (
            <button type="button" className={s.go} onClick={() => setAll(true)}>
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
    <li id={cardId(resume.id)}>
      <span className={s.version}>
        <b id={titleId}>{title}</b>
        <span>
          {job && titleKey(job) !== titleKey(title) ? <span>{job}</span> : null}
          <Edited resume={resume} now={now} />
        </span>
      </span>
      <span className={s.versionActions}>
        <Applied resume={resume} describedBy={titleId} />
        <button
          type="button"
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

function Applied({ resume, describedBy }: { resume: Resume; describedBy: string }) {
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
  return <MarkApplied resume={resume} describedBy={describedBy} copy={copy} />;
}

function More({ title, items }: { title: string; items: readonly MenuEntry[] }) {
  const { card } = useMessages("dashboard");
  return (
    <Menu
      label={fmt(card.actionsFor, { title })}
      align="end"
      triggerLabel={fmt(card.moreActionsFor, { title })}
      triggerClassName={s.more}
      trigger={<Ellipsis aria-hidden />}
      items={items}
    />
  );
}
