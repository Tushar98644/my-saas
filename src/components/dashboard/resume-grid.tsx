"use client";

import { useMemo, useState } from "react";
import { roomForCopyOf } from "@/components/account/pro-tools";
import { useNow } from "@/components/studio/use-now";
import { Lazy, lazyComponent, useOpenedOnce } from "@/components/ui/lazy";
import { toast } from "@/components/ui/toast";
import { trashWithUndo } from "@/components/ui/trash-with-undo";
import { useMessages } from "@/i18n/client";
import { isTitleTaken, resumeTitle } from "@/lib/resume/ops";
import type { Resume } from "@/lib/resume/schema";
import { useStudioStore } from "@/lib/store/resume-store";
import { groupResumes } from "./group-resumes";
import { cardId } from "./library";
import s from "./library/resumes.module.css";
import { ResumeCard, type CardActions } from "./resume-card";
import type { StudioActions } from "./use-studio-actions";

const renameDialog = lazyComponent(() => import("./rename-dialog").then((m) => m.RenameDialog));

export type ResumeGridProps = {
  resumes: readonly Resume[];
  all: readonly Resume[];
  actions: StudioActions;
  onShowBase: (id: string) => void;
};

// One wide card per resume, with the versions made from it listed inside.
export function ResumeGrid({ resumes, all, actions, onShowBase }: ResumeGridProps) {
  const { library } = useMessages("dashboard");
  const now = useNow();
  const renameResume = useStudioStore((state) => state.renameResume);
  const duplicateResume = useStudioStore((state) => state.duplicateResume);
  const [renaming, setRenaming] = useState<Resume | null>(null);
  const renameWanted = useOpenedOnce(renaming !== null);
  const byId = useMemo(() => new Map(all.map((resume) => [resume.id, resume])), [all]);
  const groups = useMemo(() => groupResumes(resumes), [resumes]);

  async function duplicate(resume: Resume) {
    if (!(await roomForCopyOf(resume))) return;
    const id = duplicateResume(resume.id);
    const copy = id ? useStudioStore.getState().resumes[id] : undefined;
    if (copy)
      toast({ title: library.copyMade, description: resumeTitle(copy), variant: "success" });
  }

  const cardActions: CardActions = {
    studio: actions,
    rename: setRenaming,
    duplicate: (target) => void duplicate(target),
    remove: (target) => trashWithUndo(target.id),
  };

  return (
    <>
      <ul className={s.cards}>
        {groups.map(({ resume, tailored }) => {
          const baseId = resume.tailor?.baseResumeId;
          return (
            <li key={resume.id} id={cardId(resume.id)}>
              <ResumeCard
                resume={resume}
                versions={tailored}
                base={baseId && baseId !== resume.id ? (byId.get(baseId) ?? null) : null}
                now={now}
                actions={cardActions}
                onShowBase={onShowBase}
              />
            </li>
          );
        })}
      </ul>

      <Lazy
        loader={renameDialog}
        wanted={renameWanted}
        props={{
          resume: renaming,
          onClose: () => setRenaming(null),
          isTaken: (title: string) => (renaming ? isTitleTaken(title, all, renaming.id) : false),
          onRename: (resume: Resume, title: string) => {
            renameResume(resume.id, title);
            setRenaming(null);
          },
        }}
      />
    </>
  );
}
