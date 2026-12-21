"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { hasContent, moveItem, patchItem, removeItem, setHidden } from "../edits";
import { entryFieldId, removeEntryWithFocus } from "../focus";
import { DIMMED_CLASSES, HiddenChip } from "../hidden-chip";
import { removeWithUndo } from "../remove-with-undo";
import { RowKeys, RowMenu } from "../row-menu";
import { useTouchLayout } from "../touch";
import { getResume } from "../use-editor";
import type { EntryItem, EntryProps, EntryStore } from "./entry-list";

export type EntryShellProps<T extends EntryItem> = EntryProps & {
  store: EntryStore<T>;
  item: T;
  title: string;
  heading?: string;
  headingLevel?: 4 | 5;
  meta?: string | null;
  // An entry with something in it can be brought back after it is removed.
  undoable?: boolean;
  move?: (items: T[], id: string, delta: -1 | 1) => T[];
  rail?: "start" | "continue";
  lead?: ReactNode;
  // The details start open until the entry has its main fields.
  complete: boolean;
  form: ReactNode;
  children?: ReactNode;
};

const REVEAL_CLASSES =
  "opacity-0 transition-opacity group-hover/entry:opacity-100 focus-within:opacity-100";

export function EntryShell<T extends EntryItem>({
  resumeId,
  entryId,
  index,
  count,
  store,
  item,
  title,
  heading = title,
  headingLevel = 4,
  meta,
  undoable = hasContent(item),
  move = moveItem,
  rail,
  lead,
  complete,
  form,
  children,
}: EntryShellProps<T>) {
  const [detailsOpen, setDetailsOpen] = useState(!complete);
  const layout = useTouchLayout();
  const detailsId = useId();
  const headingId = entryFieldId(entryId, "heading");
  const Heading = headingLevel === 5 ? "h5" : "h4";
  const onRail = rail !== undefined;
  const continues = rail === "continue";
  const hidden = item.hidden === true;
  const t = useMessages("studioEditor");
  const edit = (update: (items: T[]) => T[]) => store.edit(resumeId, update);

  function removeEntry() {
    const resume = getResume(resumeId);
    removeEntryWithFocus(resume ? store.read(resume) : [], entryId, store.addId, () =>
      edit((items) => removeItem(items, entryId)),
    );
  }

  function remove() {
    if (undoable) removeWithUndo(resumeId, title, removeEntry, t.undo);
    else removeEntry();
  }

  function toggleDetails() {
    if (detailsOpen) {
      setDetailsOpen(false);
      return;
    }
    flushSync(() => setDetailsOpen(true));
    document.getElementById(entryFieldId(entryId, "first"))?.focus();
  }

  const tools = {
    label: title,
    canMoveUp: index > 0,
    canMoveDown: index < count - 1,
    onMove: (delta: -1 | 1) => edit((items) => move(items, entryId, delta)),
    hidden,
    onToggleHidden: () =>
      edit((items) =>
        patchItem(items, entryId, (current) => setHidden(current, current.hidden !== true)),
      ),
    triggerId: entryFieldId(entryId, "remove"),
    onRemove: remove,
  };

  return (
    <li
      data-rail={rail}
      className={cn(
        "flex scroll-mt-36 flex-col gap-4 rounded-2xl bg-surface-muted p-4 not-first:mt-3 sm:p-5 lg:scroll-mt-24",
        continues && "rounded-t-none pt-0 not-first:mt-0 sm:pt-0",
        "[&:has(+[data-rail=continue])]:rounded-b-none [&:has(+[data-rail=continue])]:pb-0 sm:[&:has(+[data-rail=continue])]:pb-0",
      )}
    >
      {lead}
      <div
        className={cn(
          "group/entry flex flex-col gap-4",
          onRail && "border-l border-border-strong/40 pl-4 sm:pl-6",
          continues && "pt-6",
          hidden && DIMMED_CLASSES,
        )}
      >
        <div className="flex flex-col sm:-mr-3 sm:flex-row sm:items-start sm:gap-1">
          <div className="min-w-0 flex-1 sm:py-2.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Heading
                id={headingId}
                tabIndex={-1}
                className={cn(
                  "text-base/6 font-medium wrap-break-word",
                  hidden ? "text-muted" : "text-ink",
                )}
              >
                {heading}
              </Heading>
              {hidden ? <HiddenChip /> : null}
            </div>
            {meta ? <p className="text-sm/5 text-subtle">{meta}</p> : null}
          </div>
          <div className="-mr-2 flex items-center gap-1 max-sm:mt-1 sm:mr-0">
            <Button
              variant="ghost"
              size="sm"
              aria-expanded={detailsOpen}
              aria-controls={detailsId}
              aria-describedby={headingId}
              onClick={toggleDetails}
              className="text-muted hover:text-ink max-sm:-ml-3 max-sm:h-11 sm:mt-1"
            >
              {detailsOpen ? t.entry.hideDetails : t.entry.editDetails}
              <ChevronDown className={cn("transition-transform", detailsOpen && "rotate-180")} />
            </Button>
            {layout === "fine" ? (
              <div className={cn("ml-auto flex items-center", REVEAL_CLASSES)}>
                <RowKeys {...tools} removeLabel={fmt(t.entry.remove, { title })} />
              </div>
            ) : (
              <div className="ml-auto flex items-center">
                <RowMenu {...tools} removeLabel={t.entry.removeShort} />
              </div>
            )}
          </div>
        </div>
        <div id={detailsId} hidden={!detailsOpen}>
          {detailsOpen ? form : null}
        </div>
        {children}
      </div>
    </li>
  );
}
