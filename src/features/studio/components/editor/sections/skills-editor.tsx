"use client";

import { memo } from "react";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { newSkillGroup, type SkillGroup } from "@/features/resume/lib/schema";
import { ChipsInput } from "../chips-input";
import { addSkills, patchItem } from "../edits";
import { addButtonId, entryFieldId } from "../focus";
import { CHAR_LIMITS, LIST_LIMITS } from "../limits";
import { editList, useResumeValue } from "../use-editor";
import { EntryFields } from "./entry-fields";
import { EntryList, useEntry, type EntryProps, type EntryStore } from "./entry-list";
import { EntryShell } from "./entry-shell";

const SKILLS: EntryStore<SkillGroup> = {
  addId: addButtonId("skills"),
  limit: LIST_LIMITS.skillGroups,
  create: newSkillGroup,
  read: (resume) => resume.skills,
  edit: (resumeId, update) => editList(resumeId, "skills", update),
};

export const SkillsEditor = memo(function SkillsEditor({ resumeId }: { resumeId: string }) {
  const none = useResumeValue(resumeId, (resume) => resume.skills.length === 0, true);
  const t = useMessages("studioSections").skills;
  return (
    <EntryList
      resumeId={resumeId}
      store={SKILLS}
      empty={t.empty}
      addLabel={none ? t.add : t.addGroup}
      focusField="skills"
    >
      {(entry) => <SkillGroupEntry key={entry.entryId} {...entry} />}
    </EntryList>
  );
});

const SkillGroupEntry = memo(function SkillGroupEntry(entry: EntryProps) {
  const { resumeId, entryId, index, count } = entry;
  const group = useEntry(entry, SKILLS);
  const t = useMessages("studioSections").skills;
  if (!group) return null;

  const filled = group.items.length > 0;
  const setItems = (change: (items: string[]) => string[]) =>
    SKILLS.edit(resumeId, (groups) =>
      patchItem(groups, entryId, (current) => ({ ...current, items: change(current.items) })),
    );

  return (
    <EntryShell
      {...entry}
      store={SKILLS}
      item={group}
      title={group.label.trim() || (count === 1 ? t.label : fmt(t.group, { number: index + 1 }))}
      undoable={filled}
      complete={filled}
      form={
        <EntryFields
          resumeId={resumeId}
          store={SKILLS}
          item={group}
          fields={[
            {
              key: "label",
              label: t.groupName,
              max: CHAR_LIMITS.skillGroupLabel,
              placeholder: t.groupPlaceholder,
              hint: t.groupHint,
              optional: true,
              wide: true,
            },
          ]}
        />
      }
    >
      <ChipsInput
        id={entryFieldId(entryId, "skills")}
        label={t.label}
        labelHidden
        items={group.items}
        full={group.items.length >= LIST_LIMITS.skillsPerGroup}
        onAdd={(added) =>
          setItems((items) =>
            addSkills(items, added, LIST_LIMITS.skillsPerGroup, CHAR_LIMITS.skill),
          )
        }
        onRemove={(position) => setItems((items) => items.filter((_, i) => i !== position))}
      />
    </EntryShell>
  );
});
