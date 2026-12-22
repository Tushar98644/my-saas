"use client";

import { ArrowLeft, RotateCcw } from "lucide-react";
import { ViewLink } from "@/features/dashboard/components/view-link";
import { useMemo, useState } from "react";
import { roomForCopyOf } from "@/features/account/components/upgrade/pro-tools";
import { ROUTES } from "@/components/site/routes";
import { tailoredLabel } from "@/features/studio/components/resume-label";
import { useNow } from "@/features/studio/components/use-now";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { resumeTitle } from "@/features/resume/lib/ops";
import { daysLeft, freshTrash, TRASH_DAYS } from "@/features/resume/lib/store/history";
import {
  useStudioHydrated,
  useStudioStore,
  useTrash,
  type TrashedResume,
} from "@/features/resume/lib/store/resume-store";
import { relativeTime } from "../i18n";
import { PageHeader } from "../page-header";

const SHEET = "rounded-[18px] bg-white shadow-line";
const NOTE = `${SHEET} px-6 py-[26px] text-[16px] text-(--ink-2)`;

export function TrashPage() {
  const { trash: t } = useMessages("dashboard");
  const format = useFormat();
  const hydrated = useStudioHydrated();
  const trash = useTrash();
  const now = useNow();
  const entries = useMemo(() => (now > 0 ? freshTrash(trash, now) : []), [trash, now]);
  const [forgetting, setForgetting] = useState<TrashedResume | null>(null);
  const [emptying, setEmptying] = useState(false);

  async function restore(entry: TrashedResume) {
    if (!(await roomForCopyOf(entry.resume))) return;
    const id = useStudioStore.getState().restoreFromTrash(entry.resume.id);
    const copy = id ? useStudioStore.getState().resumes[id] : undefined;
    if (!copy) return;
    toast({ title: t.restored, description: resumeTitle(copy), variant: "success" });
  }

  function confirmForget() {
    if (!forgetting) return;
    useStudioStore.getState().deleteFromTrash(forgetting.resume.id);
    toast({ title: t.deletedForGood, description: resumeTitle(forgetting.resume) });
    setForgetting(null);
  }

  function confirmEmpty() {
    useStudioStore.getState().emptyTrash();
    toast({ title: t.emptied });
    setEmptying(false);
  }

  return (
    <div className="grid gap-[30px] pb-10">
      <PageHeader
        before={
          <ViewLink
            href={ROUTES.dashboardResumes}
            className="mb-2 inline-flex min-h-11 w-fit items-center gap-1.5 rounded-lg text-sm text-muted hover:text-ink"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {t.back}
          </ViewLink>
        }
        title={t.title}
        lead={fmt(t.intro, { days: format.number(TRASH_DAYS) })}
        actions={
          hydrated && entries.length > 0 ? (
            <Button variant="secondary" onClick={() => setEmptying(true)}>
              {t.empty}
            </Button>
          ) : null
        }
      />

      {!hydrated ? (
        <p aria-busy role="status" className={NOTE}>
          {t.loading}
        </p>
      ) : entries.length === 0 ? (
        <p className={NOTE}>{t.none}</p>
      ) : (
        <ul
          aria-label={t.list}
          className={`${SHEET} divide-y divide-(--line) px-6 max-[720px]:px-[18px]`}
        >
          {entries.map((entry) => (
            <TrashRow
              key={`${entry.resume.id}-${entry.deletedAt}`}
              entry={entry}
              now={now}
              onRestore={() => void restore(entry)}
              onForget={() => setForgetting(entry)}
            />
          ))}
        </ul>
      )}

      <Dialog
        open={forgetting !== null}
        onOpenChange={(open) => {
          if (!open) setForgetting(null);
        }}
        size="sm"
        title={t.forgetTitle}
        description={
          forgetting ? fmt(t.forgetBody, { title: resumeTitle(forgetting.resume) }) : undefined
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setForgetting(null)} data-autofocus>
              {t.keepIt}
            </Button>
            <Button variant="danger" onClick={confirmForget}>
              {t.deleteForever}
            </Button>
          </>
        }
      />

      <Dialog
        open={emptying}
        onOpenChange={setEmptying}
        size="sm"
        title={t.emptyTitle}
        description={format.plural(t.emptyBody, entries.length)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEmptying(false)} data-autofocus>
              {t.keepThem}
            </Button>
            <Button variant="danger" onClick={confirmEmpty}>
              {t.empty}
            </Button>
          </>
        }
      />
    </div>
  );
}

function TrashRow({
  entry,
  now,
  onRestore,
  onForget,
}: {
  entry: TrashedResume;
  now: number;
  onRestore: () => void;
  onForget: () => void;
}) {
  const { trash: t, card } = useMessages("dashboard");
  const format = useFormat();
  const title = resumeTitle(entry.resume);
  const left = daysLeft(entry, now);
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-6 gap-y-2 py-4 max-[720px]:grid-cols-[minmax(0,1fr)_auto]">
      <div>
        <b className="block truncate text-[16px] leading-[1.4] font-semibold text-(--ink)">
          {title}
        </b>
        <p className="mt-px text-[14.5px] leading-normal text-(--ink-2)">
          {[
            tailoredLabel(entry.resume),
            fmt(t.deleted, { time: relativeTime(format, card.justNow, entry.deletedAt, now) }),
          ]
            .filter(Boolean)
            .join(", ")}
        </p>
      </div>
      <span
        className="rounded-full bg-(--paint-sky-soft) px-[11px] py-0.5 text-[13px] leading-5 font-medium whitespace-nowrap text-(--paint-sky-ink) data-soon:bg-(--paint-coral-soft) data-soon:text-(--paint-coral-ink)"
        data-soon={left <= 3 || undefined}
      >
        {format.plural(t.daysLeft, left)}
      </span>
      <div className="flex gap-1.5 max-[720px]:col-span-full">
        <Button variant="secondary" onClick={onRestore} aria-label={fmt(t.restoreLabel, { title })}>
          <RotateCcw aria-hidden />
          {t.restore}
        </Button>
        <Button variant="ghost" onClick={onForget} aria-label={fmt(t.forgetLabel, { title })}>
          {t.deleteForever}
        </Button>
      </div>
    </li>
  );
}
