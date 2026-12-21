"use client";

import { Plus } from "lucide-react";
import { memo, useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { Button } from "@/components/ui/button";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { newExperience, type Experience } from "@/features/resume/lib/schema";
import { useStudioStore } from "@/features/resume/lib/store/resume-store";
import { countText } from "@/features/studio/components/count";
import { BulletList } from "../bullet-list";
import { dateSpan, insertAfter, metaLine, moveItem } from "../edits";
import { addButtonId, editThenFocus, entryFieldId } from "../focus";
import { CHAR_LIMITS, LIST_LIMITS } from "../limits";
import { MoveButtons } from "../move-buttons";
import { moveRoleUnit, newRole, parseRoleLayout, roleLayout } from "../roles";
import { editList, pickResume, useResumeValue } from "../use-editor";
import { EntryFields } from "./entry-fields";
import { EntryList, useEntry, type EntryProps, type EntryStore } from "./entry-list";
import { EntryShell } from "./entry-shell";

const EXPERIENCE: EntryStore<Experience> = {
  addId: addButtonId("experience"),
  limit: LIST_LIMITS.experience,
  create: newExperience,
  read: (resume) => resume.experience,
  edit: (resumeId, update) => editList(resumeId, "experience", update),
};

const NO_LAYOUT: string[] = [];

export const ExperienceEditor = memo(function ExperienceEditor({ resumeId }: { resumeId: string }) {
  const layout = useStudioStore(
    useShallow((state) => {
      const resume = pickResume(state, resumeId);
      return resume ? roleLayout(resume.experience) : NO_LAYOUT;
    }),
  );
  const units = useMemo(() => parseRoleLayout(layout), [layout]);
  const t = useMessages("studioSections").experience;

  return (
    <EntryList resumeId={resumeId} store={EXPERIENCE} empty={t.empty} addLabel={t.add}>
      {({ entryId }) => {
        const index = units.findIndex((ids) => ids.includes(entryId));
        const ids = units[index] ?? [entryId];
        return (
          <ExperienceEntry
            key={entryId}
            resumeId={resumeId}
            entryId={entryId}
            index={index}
            count={units.length}
            rolePosition={ids.indexOf(entryId)}
            roleCount={ids.length}
            firstRoleId={ids[0] ?? entryId}
          />
        );
      }}
    </EntryList>
  );
});

const companyHeadingId = (firstRoleId: string) => entryFieldId(firstRoleId, "company");

// Jobs in a row at one company share its header; index and count are the company's place in the list.
type ExperienceEntryProps = EntryProps & {
  rolePosition: number;
  roleCount: number;
  firstRoleId: string;
};

const ExperienceEntry = memo(function ExperienceEntry({
  rolePosition,
  roleCount,
  firstRoleId,
  ...entry
}: ExperienceEntryProps) {
  const { resumeId, entryId, index, count } = entry;
  const job = useEntry(entry, EXPERIENCE);
  const sections = useMessages("studioSections");
  const t = sections.experience;
  if (!job) return null;

  const grouped = roleCount > 1;
  const headingId = entryFieldId(entryId, "heading");
  const role = job.title.trim();
  const company = job.company.trim();
  const title = role && company ? fmt(t.roleAt, { role, company }) : role || company || t.newJob;
  const offerRole = company !== "" && rolePosition === roleCount - 1;
  const place = grouped
    ? ({
        index: rolePosition,
        count: roleCount,
        title: fmt(t.roleAt, { role: role || t.newRole, company }),
        heading: role || t.newRole,
        headingLevel: 5,
        rail: rolePosition === 0 ? "start" : "continue",
        move: moveItem<Experience>,
      } as const)
    : { title, move: moveRoleUnit<Experience> };

  return (
    <EntryShell
      {...entry}
      {...place}
      store={EXPERIENCE}
      item={job}
      lead={
        grouped && rolePosition === 0 ? (
          <CompanyHeader
            resumeId={resumeId}
            roleId={entryId}
            company={company}
            roles={roleCount}
            canMoveUp={index > 0}
            canMoveDown={index < count - 1}
          />
        ) : null
      }
      meta={metaLine([dateSpan(job.startDate, job.endDate), job.location])}
      complete={role !== "" && company !== ""}
      form={
        <EntryFields
          resumeId={resumeId}
          store={EXPERIENCE}
          item={job}
          presentLabel={t.present}
          fields={[
            {
              key: "title",
              label: t.title,
              max: CHAR_LIMITS.jobTitle,
              placeholder: t.titlePlaceholder,
            },
            {
              key: "company",
              label: t.company,
              max: CHAR_LIMITS.company,
              placeholder: "Northwind",
            },
            {
              key: "location",
              label: t.location,
              max: CHAR_LIMITS.jobLocation,
              placeholder: t.locationPlaceholder,
              optional: true,
              wide: true,
            },
          ]}
        />
      }
    >
      <BulletList
        resumeId={resumeId}
        section="experience"
        parentId={entryId}
        ownerHeadingId={grouped ? `${headingId} ${companyHeadingId(firstRoleId)}` : headingId}
        bullets={job.bullets}
        title={sections.whatYouDid}
        actions={
          offerRole ? (
            <AddRoleButton resumeId={resumeId} afterId={entryId} firstRoleId={firstRoleId} />
          ) : null
        }
      />
    </EntryShell>
  );
});

const REVEAL_CLASSES =
  "opacity-0 transition-opacity group-hover/company:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100";

function CompanyHeader({
  resumeId,
  roleId,
  company,
  roles,
  canMoveUp,
  canMoveDown,
}: {
  resumeId: string;
  roleId: string;
  company: string;
  roles: number;
  canMoveUp: boolean;
  canMoveDown: boolean;
}) {
  const t = useMessages("studioSections").experience;
  const format = useFormat();
  return (
    <div className="group/company flex items-start gap-1 sm:-mr-3">
      <div className="min-w-0 flex-1 py-2.5">
        <h4 id={companyHeadingId(roleId)} className="text-base/6 font-medium break-words text-ink">
          {company}
        </h4>
        <p className="text-sm/5 text-subtle">{countText(format, t.roles, roles)}</p>
      </div>
      <MoveButtons
        label={company}
        canMoveUp={canMoveUp}
        canMoveDown={canMoveDown}
        onMove={(delta) => EXPERIENCE.edit(resumeId, (jobs) => moveRoleUnit(jobs, roleId, delta))}
        className={REVEAL_CLASSES}
      />
    </div>
  );
}

function AddRoleButton({
  resumeId,
  afterId,
  firstRoleId,
}: {
  resumeId: string;
  afterId: string;
  firstRoleId: string;
}) {
  const company = useResumeValue(
    resumeId,
    (resume) => resume.experience.find((job) => job.id === firstRoleId)?.company.trim() ?? "",
    "",
  );
  const full = useResumeValue(
    resumeId,
    (resume) => resume.experience.length >= LIST_LIMITS.experience,
    false,
  );
  const t = useMessages("studioSections").experience;

  function add() {
    const job = newRole(company);
    editThenFocus(
      () => EXPERIENCE.edit(resumeId, (jobs) => insertAfter(jobs, afterId, [job])),
      entryFieldId(job.id, "first"),
    );
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={add}
      disabled={full}
      className="text-muted hover:text-ink max-sm:h-11"
    >
      <Plus />
      {fmt(t.addRole, { company })}
    </Button>
  );
}
