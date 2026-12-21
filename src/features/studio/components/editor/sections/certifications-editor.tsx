"use client";

import { memo } from "react";
import { useMessages } from "@/i18n/client";
import { newCertification, type Certification } from "@/features/resume/lib/schema";
import { metaLine } from "../edits";
import { addButtonId } from "../focus";
import { CHAR_LIMITS, LIST_LIMITS } from "../limits";
import { editList } from "../use-editor";
import { EntryFields } from "./entry-fields";
import { EntryList, useEntry, type EntryProps, type EntryStore } from "./entry-list";
import { EntryShell } from "./entry-shell";

const CERTIFICATIONS: EntryStore<Certification> = {
  addId: addButtonId("certifications"),
  limit: LIST_LIMITS.certifications,
  create: newCertification,
  read: (resume) => resume.certifications,
  edit: (resumeId, update) => editList(resumeId, "certifications", update),
};

export const CertificationsEditor = memo(function CertificationsEditor({
  resumeId,
}: {
  resumeId: string;
}) {
  const t = useMessages("studioSections").certifications;
  return (
    <EntryList resumeId={resumeId} store={CERTIFICATIONS} empty={t.empty} addLabel={t.add}>
      {(entry) => <CertificationEntry key={entry.entryId} {...entry} />}
    </EntryList>
  );
});

const CertificationEntry = memo(function CertificationEntry(entry: EntryProps) {
  const certification = useEntry(entry, CERTIFICATIONS);
  const t = useMessages("studioSections").certifications;
  if (!certification) return null;
  const name = certification.name.trim();

  return (
    <EntryShell
      {...entry}
      store={CERTIFICATIONS}
      item={certification}
      title={name || t.newItem}
      meta={metaLine([certification.issuer, certification.date])}
      complete={name !== ""}
      form={
        <EntryFields
          resumeId={entry.resumeId}
          store={CERTIFICATIONS}
          item={certification}
          fields={[
            {
              key: "name",
              label: t.name,
              max: CHAR_LIMITS.certName,
              placeholder: "Google Data Analytics Certificate",
              wide: true,
            },
            {
              key: "issuer",
              label: t.issuer,
              max: CHAR_LIMITS.certIssuer,
              placeholder: "Google",
              optional: true,
            },
            {
              key: "date",
              label: t.date,
              max: CHAR_LIMITS.certDate,
              placeholder: t.datePlaceholder,
              optional: true,
            },
          ]}
        />
      }
    />
  );
});
