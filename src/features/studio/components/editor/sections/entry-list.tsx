"use client";

import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { Bullet, Resume } from "@/features/resume/lib/schema";
import { editThenFocus, entryFieldId } from "../focus";
import { useItemIds, useResumeValue } from "../use-editor";

export type EntryItem = {
  id: string;
  hidden?: boolean;
  bullets?: Bullet[];
  startDate?: string;
  endDate?: string;
};

export type EntryProps = { resumeId: string; entryId: string; index: number; count: number };

// One list of entries on the resume: how to read it, change it and add to it.
export type EntryStore<T extends EntryItem> = {
  addId: string;
  limit: number;
  create: () => T;
  read: (resume: Resume) => T[];
  edit: (resumeId: string, update: (items: T[]) => T[]) => void;
};

export function useEntry<T extends EntryItem>(
  { resumeId, entryId }: EntryProps,
  store: EntryStore<T>,
): T | undefined {
  return useResumeValue(
    resumeId,
    (resume) => store.read(resume).find((item) => item.id === entryId),
    undefined,
  );
}

export type EntryListProps<T extends EntryItem> = {
  resumeId: string;
  store: EntryStore<T>;
  empty: string;
  addLabel: string;
  focusField?: string;
  children: (entry: EntryProps) => ReactNode;
};

export function EntryList<T extends EntryItem>({
  resumeId,
  store,
  empty,
  addLabel,
  focusField = "first",
  children,
}: EntryListProps<T>) {
  const ids = useItemIds(resumeId, store.read);
  const { limit } = store;
  const full = ids.length >= limit;
  const t = useMessages("studioEditor").entry;

  function add() {
    const item = store.create();
    editThenFocus(
      () => store.edit(resumeId, (items) => (items.length >= limit ? items : [...items, item])),
      entryFieldId(item.id, focusField),
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {ids.length > 0 ? (
        // Safari drops list semantics from lists without bullets unless the role is explicit.
        <ol role="list" className="flex flex-col">
          {ids.map((entryId, index) => children({ resumeId, entryId, index, count: ids.length }))}
        </ol>
      ) : (
        <p className="text-sm text-muted">{empty}</p>
      )}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Button id={store.addId} variant="secondary" onClick={add} disabled={full}>
          <Plus />
          {addLabel}
        </Button>
        {full ? <p className="text-sm text-muted">{fmt(t.full, { max: limit })}</p> : null}
      </div>
    </div>
  );
}
