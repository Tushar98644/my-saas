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
import { useProTools } from "@/features/account/components/pro-tools";
import { Menu } from "@/components/ui/menu";
import { useMessages } from "@/i18n/client";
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
      triggerClassName="inline-flex h-[46px] items-center gap-[9px] rounded-full bg-neutral-950 px-[18px] text-[15px] font-medium text-white hover:bg-neutral-800"
      trigger={
        <>
          <Plus aria-hidden className="size-[17px]" />
          {t.label}
          <ChevronDown aria-hidden className="size-[17px] text-[#bdbdbd]" />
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
