"use client";

import { memo } from "react";
import { useMessages } from "@/i18n/client";
import { newProject, type Project } from "@/features/resume/lib/schema";
import { BulletList } from "../bullet-list";
import { dateSpan, metaLine } from "../edits";
import { addButtonId, entryFieldId } from "../focus";
import { CHAR_LIMITS, LIST_LIMITS } from "../limits";
import { editList } from "../use-editor";
import { EntryFields } from "./entry-fields";
import { EntryList, useEntry, type EntryProps, type EntryStore } from "./entry-list";
import { EntryShell } from "./entry-shell";

const PROJECTS: EntryStore<Project> = {
  addId: addButtonId("projects"),
  limit: LIST_LIMITS.projects,
  create: newProject,
  read: (resume) => resume.projects,
  edit: (resumeId, update) => editList(resumeId, "projects", update),
};

export const ProjectsEditor = memo(function ProjectsEditor({ resumeId }: { resumeId: string }) {
  const t = useMessages("studioSections").projects;
  return (
    <EntryList resumeId={resumeId} store={PROJECTS} empty={t.empty} addLabel={t.add}>
      {(entry) => <ProjectEntry key={entry.entryId} {...entry} />}
    </EntryList>
  );
});

const ProjectEntry = memo(function ProjectEntry(entry: EntryProps) {
  const { resumeId, entryId } = entry;
  const project = useEntry(entry, PROJECTS);
  const sections = useMessages("studioSections");
  const t = sections.projects;
  if (!project) return null;
  const name = project.name.trim();

  return (
    <EntryShell
      {...entry}
      store={PROJECTS}
      item={project}
      title={name || t.newItem}
      meta={metaLine([project.link, dateSpan(project.startDate ?? "", project.endDate ?? "")])}
      complete={name !== ""}
      form={
        <EntryFields
          resumeId={resumeId}
          store={PROJECTS}
          item={project}
          presentLabel={t.present}
          fields={[
            {
              key: "name",
              label: t.name,
              max: CHAR_LIMITS.projectName,
              placeholder: t.namePlaceholder,
            },
            {
              key: "link",
              label: t.link,
              max: CHAR_LIMITS.projectLink,
              placeholder: "github.com/alex/budget",
              optional: true,
              kind: "url",
            },
            {
              key: "tech",
              label: t.tools,
              max: CHAR_LIMITS.projectTech,
              placeholder: "React, Node.js, PostgreSQL",
              optional: true,
              wide: true,
            },
          ]}
        />
      }
    >
      <BulletList
        resumeId={resumeId}
        section="projects"
        parentId={entryId}
        ownerHeadingId={entryFieldId(entryId, "heading")}
        bullets={project.bullets}
        title={sections.whatYouDid}
      />
    </EntryShell>
  );
});
