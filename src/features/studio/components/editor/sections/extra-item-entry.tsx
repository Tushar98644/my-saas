"use client";

import { memo } from "react";
import { useMessages } from "@/i18n/client";
import {
  extrasOf,
  newExtraItem,
  type ExtraItem,
  type ExtraKind,
} from "@/features/resume/lib/schema";
import { BulletList } from "../bullet-list";
import { metaLine } from "../edits";
import { addButtonId, entryFieldId } from "../focus";
import { CHAR_LIMITS, LIST_LIMITS } from "../limits";
import { editResume } from "../use-editor";
import { EntryFields, type EntryField } from "./entry-fields";
import { EntryList, useEntry, type EntryProps, type EntryStore } from "./entry-list";
import { EntryShell } from "./entry-shell";
import { editExtraItems, extraForms, extraItemHeading } from "./extras";

function itemStore(sectionId: string): EntryStore<ExtraItem> {
  return {
    addId: addButtonId(`extra-${sectionId}`),
    limit: LIST_LIMITS.extraItems,
    create: newExtraItem,
    read: (resume) => extrasOf(resume).find((section) => section.id === sectionId)?.items ?? [],
    edit: (resumeId, update) =>
      editResume(resumeId, (resume) => editExtraItems(resume, sectionId, update)),
  };
}

type SectionProps = { sectionId: string; kind: ExtraKind };

export const ExtraItems = memo(function ExtraItems({
  resumeId,
  sectionId,
  kind,
}: SectionProps & { resumeId: string }) {
  const form = extraForms(useMessages("studioSections").extras)[kind];
  return (
    <EntryList
      resumeId={resumeId}
      store={itemStore(sectionId)}
      empty={form.empty}
      addLabel={form.addLabel}
    >
      {(entry) => (
        <ExtraItemEntry key={entry.entryId} {...entry} sectionId={sectionId} kind={kind} />
      )}
    </EntryList>
  );
});

const ExtraItemEntry = memo(function ExtraItemEntry({
  sectionId,
  kind,
  ...entry
}: SectionProps & EntryProps) {
  const { resumeId, entryId } = entry;
  const store = itemStore(sectionId);
  const item = useEntry(entry, store);
  const t = useMessages("studioSections").extras;
  if (!item) return null;

  const form = extraForms(t)[kind];
  // A kind that doesn't ask for a date or details still shows the ones an import found.
  const date = form.date ?? (item.date.trim() ? { label: t.date, placeholder: "" } : null);
  const detail = form.detail ?? (item.detail.trim() ? { label: t.details, placeholder: "" } : null);
  const fields: EntryField<ExtraItem>[] = [
    { key: "title", max: CHAR_LIMITS.extraTitle, ...form.title },
    { key: "subtitle", max: CHAR_LIMITS.extraSubtitle, optional: true, ...form.subtitle },
  ];
  if (date) fields.push({ key: "date", max: CHAR_LIMITS.extraDate, optional: true, ...date });
  if (detail) {
    fields.push({
      key: "detail",
      max: CHAR_LIMITS.extraDetail,
      optional: true,
      wide: true,
      kind: "long",
      ...detail,
    });
  }

  return (
    <EntryShell
      {...entry}
      store={store}
      item={item}
      title={extraItemHeading(item, form)}
      meta={metaLine([item.subtitle, item.date])}
      complete={item.title.trim() !== "" || item.detail.trim() !== ""}
      form={<EntryFields resumeId={resumeId} store={store} item={item} fields={fields} />}
    >
      {form.lines !== null || item.bullets.length > 0 ? (
        <BulletList
          resumeId={resumeId}
          section="extras"
          parentId={entryId}
          ownerHeadingId={entryFieldId(entryId, "heading")}
          bullets={item.bullets}
          title={form.lines ?? t.lines}
        />
      ) : null}
    </EntryShell>
  );
});
