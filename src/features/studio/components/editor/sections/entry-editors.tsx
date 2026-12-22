"use client";

import { memo } from "react";
import type { Messages } from "@/i18n/messages";
import { useMessages } from "@/i18n/client";
import {
  newCertification,
  newEducation,
  newProject,
  type Certification,
  type Education,
  type Project,
} from "@/features/resume/lib/schema";
import { BulletList } from "../bullet-list";
import { dateSpan, metaLine } from "../edits";
import { addButtonId, entryFieldId } from "../focus";
import { CHAR_LIMITS as MAX, LIST_LIMITS } from "../limits";
import { editList } from "../use-editor";
import { EntryFields, type EntryField } from "./entry-fields";
import { EntryList, useEntry, type EntryProps, type EntryStore } from "./entry-list";
import { EntryShell } from "./entry-shell";

type Copy = Messages["studioSections"];
type Items = { projects: Project; education: Education; certifications: Certification };

type View<K extends keyof Items> = {
  title: string;
  meta: string[];
  // The box that has to be filled before the details start closed.
  complete: string;
  presentLabel?: string;
  lines?: { title: string; addLabel?: string };
  fields: EntryField<Items[K]>[];
};

// The projects, education and certifications sections: the same list of entries, each with its own boxes.
function entryEditor<K extends keyof Items>(
  section: K,
  create: () => Items[K],
  view: (item: Items[K], t: Copy) => View<K>,
) {
  const store = {
    addId: addButtonId(section),
    limit: LIST_LIMITS[section],
    create,
    read: (resume) => resume[section],
    // The compiler can't see that a section's list is its own items' list.
    edit: (resumeId, update) => editList(resumeId, section, update as never),
  } as EntryStore<Items[K]>;

  const Entry = memo(function Entry(entry: EntryProps) {
    const { resumeId, entryId } = entry;
    const item = useEntry(entry, store);
    const t = useMessages("studioSections");
    if (!item) return null;
    const { title, meta, complete, presentLabel, lines, fields } = view(item, t);
    return (
      <EntryShell
        {...entry}
        store={store}
        item={item}
        title={title || t[section].newItem}
        meta={metaLine(meta)}
        complete={complete.trim() !== ""}
        form={<EntryFields {...{ resumeId, store, item, fields, presentLabel }} />}
      >
        {lines && section !== "certifications" && (
          <BulletList
            resumeId={resumeId}
            section={section}
            parentId={entryId}
            ownerHeadingId={entryFieldId(entryId, "heading")}
            bullets={(item as Project).bullets}
            {...lines}
          />
        )}
      </EntryShell>
    );
  });

  return memo(function EntryEditor({ resumeId }: { resumeId: string }) {
    const t = useMessages("studioSections")[section];
    return (
      <EntryList resumeId={resumeId} store={store} empty={t.empty} addLabel={t.add}>
        {(entry) => <Entry key={entry.entryId} {...entry} />}
      </EntryList>
    );
  });
}

export const ProjectsEditor = entryEditor(
  "projects",
  newProject,
  (item, { projects: t, ...all }) => ({
    title: item.name.trim(),
    meta: [item.link, dateSpan(item.startDate ?? "", item.endDate ?? "")],
    complete: item.name,
    presentLabel: t.present,
    lines: { title: all.whatYouDid },
    fields: [
      { key: "name", label: t.name, max: MAX.projectName, placeholder: t.namePlaceholder },
      {
        key: "link",
        label: t.link,
        max: MAX.projectLink,
        placeholder: "github.com/alex/budget",
        optional: true,
        kind: "url",
      },
      {
        key: "tech",
        label: t.tools,
        max: MAX.projectTech,
        placeholder: "React, Node.js, PostgreSQL",
        optional: true,
        wide: true,
      },
    ],
  }),
);

export const EducationEditor = entryEditor("education", newEducation, (item, { education: t }) => ({
  title: [item.degree, item.school].filter(Boolean).join(", "),
  meta: [item.field, dateSpan(item.startDate, item.endDate), item.location],
  complete: item.school,
  presentLabel: t.present,
  lines: { title: t.details, addLabel: t.addDetail },
  fields: [
    { key: "school", label: t.school, max: MAX.school, placeholder: t.schoolPlaceholder },
    {
      key: "degree",
      label: t.degree,
      max: MAX.degree,
      placeholder: t.degreePlaceholder,
      optional: true,
    },
    {
      key: "field",
      label: t.field,
      max: MAX.field,
      placeholder: t.fieldPlaceholder,
      optional: true,
    },
    {
      key: "location",
      label: t.location,
      max: MAX.schoolLocation,
      placeholder: t.locationPlaceholder,
      optional: true,
    },
  ],
}));

export const CertificationsEditor = entryEditor(
  "certifications",
  newCertification,
  (item, { certifications: t }) => ({
    title: item.name.trim(),
    meta: [item.issuer, item.date],
    complete: item.name,
    fields: [
      {
        key: "name",
        label: t.name,
        max: MAX.certName,
        placeholder: "Google Data Analytics Certificate",
        wide: true,
      },
      {
        key: "issuer",
        label: t.issuer,
        max: MAX.certIssuer,
        placeholder: "Google",
        optional: true,
      },
      {
        key: "date",
        label: t.date,
        max: MAX.certDate,
        placeholder: t.datePlaceholder,
        optional: true,
      },
    ],
  }),
);
