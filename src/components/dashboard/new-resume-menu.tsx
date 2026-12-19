"use client";

import {
  ChevronDown,
  FileArchive,
  FileBraces,
  FilePlus2,
  FileText,
  FileUp,
  Plus,
  WandSparkles,
} from "lucide-react";
import { useProTools } from "@/components/account/pro-tools";
import { Menu } from "@/components/ui/menu";
import { useMessages } from "@/i18n/client";
import s from "./library/resumes.module.css";
import type { StudioActions } from "./use-studio-actions";

export type NewResumeMenuProps = {
  actions: StudioActions;
  align?: "start" | "end";
};

export function NewResumeMenu({ actions, align = "start" }: NewResumeMenuProps) {
  const { newResume: t } = useMessages("dashboard");
  const draftsNeedPro = useProTools() === false;
  return (
    <Menu
      label={t.label}
      align={align}
      triggerClassName={s.newButton}
      trigger={
        <>
          <Plus aria-hidden />
          {t.label}
          <ChevronDown aria-hidden />
        </>
      }
      className="w-80"
      items={[
        {
          label: t.uploadLabel,
          description: t.uploadDetail,
          icon: FileUp,
          onSelect: actions.upload,
        },
        {
          label: t.guidedLabel,
          description: t.guidedDetail,
          icon: WandSparkles,
          pro: draftsNeedPro,
          onSelect: actions.guided,
        },
        {
          label: t.linkedinLabel,
          description: t.linkedinDetail,
          icon: FileArchive,
          onSelect: actions.linkedin,
        },
        {
          label: t.jsonLabel,
          description: t.jsonDetail,
          icon: FileBraces,
          onSelect: actions.jsonResume,
        },
        "separator",
        {
          label: t.scratchLabel,
          description: t.scratchDetail,
          icon: FilePlus2,
          onSelect: actions.scratch,
        },
        {
          label: t.sampleLabel,
          description: t.sampleDetail,
          icon: FileText,
          onSelect: actions.sample,
        },
      ]}
    />
  );
}
