"use client";

import {
  Award,
  BookOpen,
  HandHeart,
  Languages,
  ListPlus,
  Plus,
  TriangleExclamationPoint,
  type LucideIcon,
} from "lucide-react";
import { memo } from "react";
import { flushSync } from "react-dom";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Menu } from "@/components/ui/menu";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import {
  EXTRA_KINDS,
  extrasOf,
  newExtraSection,
  type ExtraKind,
  type Resume,
} from "@/features/resume/lib/schema";
import { hasContent, pickNeighbor, setHidden } from "../edits";
import { ExtraItems } from "./extra-item-entry";
import {
  appendExtraSection,
  defaultExtraTitle,
  moveExtraSection,
  patchExtraSection,
  removeExtraSection,
  renameExtraSection,
} from "./extras";
import { editThenFocus, entryFieldId, sectionDomId } from "../focus";
import { CHAR_LIMITS, LIST_LIMITS } from "../limits";
import { countText } from "@/features/studio/components/count";
import { MoveButtons } from "../move-buttons";
import { SectionCard } from "./section-card";
import {
  editResume,
  getResume,
  useExtraSectionMeta,
  useItemIds,
  useResumeValue,
} from "../use-editor";

const ADD_SECTION_ID = "fix-add-extra-section";

const KIND_ICONS: Record<ExtraKind, LucideIcon> = {
  languages: Languages,
  awards: Award,
  volunteering: HandHeart,
  publications: BookOpen,
  custom: ListPlus,
};

const toggleIdOf = (sectionId: string) => entryFieldId(sectionId, "section");

function focusAddSection() {
  document.getElementById(ADD_SECTION_ID)?.querySelector("button")?.focus();
}

export const ExtrasArea = memo(function ExtrasArea({ resumeId }: { resumeId: string }) {
  const ids = useItemIds(resumeId, (resume) => extrasOf(resume));
  const full = ids.length >= LIST_LIMITS.extraSections;
  const t = useMessages("studioSections").extras;

  function add(kind: ExtraKind) {
    const section = newExtraSection(kind);
    const first = section.items[0];
    editThenFocus(
      () => editResume(resumeId, (resume) => appendExtraSection(resume, section)),
      first ? entryFieldId(first.id, "first") : toggleIdOf(section.id),
    );
  }

  return (
    <>
      {ids.map((id, index) => (
        <ExtraSectionCard
          key={id}
          resumeId={resumeId}
          sectionId={id}
          index={index}
          count={ids.length}
        />
      ))}
      <div id={ADD_SECTION_ID} className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-1">
        {full ? (
          <>
            <Button variant="secondary" disabled>
              <Plus />
              {t.addSection}
            </Button>
            <p className="text-sm text-muted">{fmt(t.full, { max: LIST_LIMITS.extraSections })}</p>
          </>
        ) : (
          <>
            <Menu
              label={t.addSection}
              triggerClassName={buttonClasses({ variant: "secondary" })}
              trigger={
                <>
                  <Plus aria-hidden />
                  {t.addSection}
                </>
              }
              items={EXTRA_KINDS.map((kind) => ({
                label: t.kinds[kind].name,
                icon: KIND_ICONS[kind],
                description: t.kinds[kind].description,
                onSelect: () => add(kind),
              }))}
            />
            {ids.length === 0 ? <p className="text-sm text-muted">{t.hint}</p> : null}
          </>
        )}
      </div>
    </>
  );
});

type ExtraSectionCardProps = { resumeId: string; sectionId: string; index: number; count: number };

const ExtraSectionCard = memo(function ExtraSectionCard({
  resumeId,
  sectionId,
  index,
  count,
}: ExtraSectionCardProps) {
  const meta = useExtraSectionMeta(resumeId, sectionId);
  const editor = useMessages("studioEditor");
  const format = useFormat();
  const filled = useResumeValue(
    resumeId,
    (resume) =>
      extrasOf(resume).some(({ id, items }) => id === sectionId && items.some(hasContent)),
    false,
  );
  const title = meta.title.trim() || defaultExtraTitle(meta.kind);
  const edit = (update: (resume: Resume) => Resume) => editResume(resumeId, update);

  function remove() {
    const resume = getResume(resumeId);
    const ids = (resume ? extrasOf(resume) : []).map((section) => section.id);
    const neighbor = pickNeighbor(ids, sectionId, "next");
    flushSync(() => edit((resume) => removeExtraSection(resume, sectionId)));
    if (neighbor) document.getElementById(toggleIdOf(neighbor.id))?.focus();
    else focusAddSection();
  }

  return (
    <SectionCard
      title={title}
      count={meta.count}
      toggleId={toggleIdOf(sectionId)}
      sectionId={sectionDomId(sectionId)}
      status={
        meta.needWork > 0 ? (
          <Badge variant="warn">
            <TriangleExclamationPoint />
            {countText(format, editor.counts.needWork, meta.needWork)}
          </Badge>
        ) : null
      }
      actions={
        <MoveButtons
          label={title}
          canMoveUp={index > 0}
          canMoveDown={index < count - 1}
          onMove={(delta) => edit((resume) => moveExtraSection(resume, sectionId, delta))}
        />
      }
      options={{
        rename: {
          value: title,
          placeholder: defaultExtraTitle(meta.kind),
          maxLength: CHAR_LIMITS.extraSectionTitle,
          onSave: (next) => edit((resume) => renameExtraSection(resume, sectionId, next)),
        },
        hidden: meta.hidden,
        onToggleHidden: () =>
          edit((resume) =>
            patchExtraSection(resume, sectionId, (section) =>
              setHidden(section, section.hidden !== true),
            ),
          ),
        remove: { undoable: filled, run: remove, resumeId },
      }}
    >
      <ExtraItems resumeId={resumeId} sectionId={sectionId} kind={meta.kind} />
    </SectionCard>
  );
});
