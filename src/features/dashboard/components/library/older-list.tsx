"use client";

import { useState } from "react";
import { Spinner } from "@/components/ui/spinner";
import { trashWithUndo } from "@/components/ui/trash-with-undo";
import { useNow } from "@/features/studio/components/use-now";
import { resumeTitle } from "@/features/resume/lib/ops";
import type { OlderCopy } from "@/features/resume/lib/sync/api-types";
import { bringCopy } from "@/features/resume/lib/sync/use-cloud-sync";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { Edited, jobOf, KEY, QUIET } from "../resume-card";
import { TEXT_BUTTON } from "../text-link";
import type { StudioActions } from "../use-studio-actions";

const FIRST = 10;

export function OlderList({
  copies,
  actions,
}: {
  copies: readonly OlderCopy[];
  actions: StudioActions;
}) {
  const t = useMessages("dashboard");
  const { library, card } = t;
  const format = useFormat();
  const now = useNow();
  const [all, setAll] = useState(false);
  const [busy, setBusy] = useState<{ id: string; opening: boolean } | null>(null);

  async function bring(id: string, opening: boolean) {
    setBusy({ id, opening });
    if (await bringCopy(id)) {
      if (opening) actions.open(id, "fix");
      else trashWithUndo(id);
    }
    setBusy(null);
  }

  return (
    <section
      aria-labelledby="older-copies"
      className="rounded-[20px]! bg-white px-[26px] pt-5 pb-2.5 shadow-line max-[760px]:px-[18px]"
    >
      <h2 id="older-copies" className="font-sans text-[17px] font-semibold text-(--ink)">
        {library.olderTitle}
      </h2>
      <p className="text-[14px] leading-normal text-(--ink-2)">{library.olderText}</p>
      <ul className="mt-2">
        {(all ? copies : copies.slice(0, FIRST)).map((copy) => {
          const titleId = `older-${copy.id}`;
          const opening = busy?.opening === true && busy.id === copy.id;
          return (
            <li
              key={copy.id}
              className="flex min-h-16.5 items-center gap-5 py-2.5 not-first:border-t not-first:border-(--line) max-[760px]:flex-col max-[760px]:items-stretch max-[760px]:gap-1.5"
            >
              <span className="grid min-w-0 flex-1">
                <b
                  id={titleId}
                  className="text-[15.5px] leading-[1.4] font-semibold wrap-anywhere text-(--ink)"
                >
                  {resumeTitle(copy)}
                </b>
                <span className="flex flex-wrap gap-x-3.5 text-[14px] leading-normal text-(--ink-2)">
                  <span>{jobOf(copy.tailor, t)}</span>
                  <Edited at={copy.updatedAt} now={now} />
                </span>
              </span>
              <span className="flex items-center gap-1.5">
                <button
                  type="button"
                  className={KEY}
                  disabled={busy !== null}
                  aria-busy={opening || undefined}
                  onClick={() => void bring(copy.id, true)}
                  aria-describedby={titleId}
                >
                  {opening ? <Spinner /> : null}
                  {card.open}
                </button>
                <button
                  type="button"
                  className={QUIET}
                  disabled={busy !== null}
                  onClick={() => void bring(copy.id, false)}
                  aria-describedby={titleId}
                >
                  {card.delete}
                </button>
              </span>
            </li>
          );
        })}
      </ul>
      {!all && copies.length > FIRST ? (
        <button
          type="button"
          className={`${TEXT_BUTTON} mt-1 mb-2 min-h-10`}
          onClick={() => setAll(true)}
        >
          {fmt(card.showAll, { count: format.number(copies.length) })}
        </button>
      ) : null}
    </section>
  );
}
