"use client";

import { useMemo, useState } from "react";
import { roomForCopyOf } from "@/features/account/components/upgrade/pro-tools";
import { useNow } from "@/features/studio/components/use-now";
import { Lazy, lazyComponent, useOpenedOnce } from "@/components/ui/lazy";
import { toast } from "@/components/ui/toast";
import { trashWithUndo } from "@/components/ui/trash-with-undo";
import { useMessages } from "@/i18n/client";
import { isTitleTaken, resumeTitle } from "@/features/resume/lib/ops";
import type { Resume } from "@/features/resume/lib/schema";
import { useStudioStore } from "@/features/resume/lib/store/resume-store";
import { groupResumes } from "./group-resumes";
import { cardId } from "./library";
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
      <ul className="grid gap-5">
        {groups.map(({ resume, tailored }) => {
          const baseId = resume.tailor?.baseResumeId;
          return (
            <li key={resume.id} id={cardId(resume.id)} className="scroll-mt-23">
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
