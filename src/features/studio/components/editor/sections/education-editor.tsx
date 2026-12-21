"use client";

import { memo } from "react";
import { useMessages } from "@/i18n/client";
import { newEducation, type Education } from "@/features/resume/lib/schema";
import { BulletList } from "../bullet-list";
import { dateSpan, metaLine } from "../edits";
import { addButtonId, entryFieldId } from "../focus";
import { CHAR_LIMITS, LIST_LIMITS } from "../limits";
import { editList } from "../use-editor";
import { EntryFields } from "./entry-fields";
import { EntryList, useEntry, type EntryProps, type EntryStore } from "./entry-list";
import { EntryShell } from "./entry-shell";

const EDUCATION: EntryStore<Education> = {
  addId: addButtonId("education"),
  limit: LIST_LIMITS.education,
  create: newEducation,
  read: (resume) => resume.education,
  edit: (resumeId, update) => editList(resumeId, "education", update),
};

export const EducationEditor = memo(function EducationEditor({ resumeId }: { resumeId: string }) {
  const t = useMessages("studioSections").education;
  return (
    <EntryList resumeId={resumeId} store={EDUCATION} empty={t.empty} addLabel={t.add}>
      {(entry) => <EducationEntry key={entry.entryId} {...entry} />}
    </EntryList>
  );
});

const EducationEntry = memo(function EducationEntry(entry: EntryProps) {
  const { resumeId, entryId } = entry;
  const school = useEntry(entry, EDUCATION);
  const t = useMessages("studioSections").education;
  if (!school) return null;

  return (
    <EntryShell
      {...entry}
      store={EDUCATION}
      item={school}
      title={[school.degree, school.school].filter(Boolean).join(", ") || t.newItem}
      meta={metaLine([school.field, dateSpan(school.startDate, school.endDate), school.location])}
      complete={school.school.trim() !== ""}
      form={
        <EntryFields
          resumeId={resumeId}
          store={EDUCATION}
          item={school}
          presentLabel={t.present}
          fields={[
            {
              key: "school",
              label: t.school,
              max: CHAR_LIMITS.school,
              placeholder: t.schoolPlaceholder,
            },
            {
              key: "degree",
              label: t.degree,
              max: CHAR_LIMITS.degree,
              placeholder: t.degreePlaceholder,
              optional: true,
            },
            {
              key: "field",
              label: t.field,
              max: CHAR_LIMITS.field,
              placeholder: t.fieldPlaceholder,
              optional: true,
            },
            {
              key: "location",
              label: t.location,
              max: CHAR_LIMITS.schoolLocation,
              placeholder: t.locationPlaceholder,
              optional: true,
            },
          ]}
        />
      }
    >
      <BulletList
        resumeId={resumeId}
        section="education"
        parentId={entryId}
        ownerHeadingId={entryFieldId(entryId, "heading")}
        bullets={school.bullets}
        title={t.details}
        addLabel={t.addDetail}
      />
    </EntryShell>
  );
});
