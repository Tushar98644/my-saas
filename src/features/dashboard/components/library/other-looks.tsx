"use client";

import { useRouter } from "next/navigation";
import { openFormat } from "@/features/resume/components/formats/apply-format";
import { ROUTES } from "@/components/site/routes";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { templateOf } from "@/features/resume/lib/pdf/templates";
import { resumeTitle } from "@/features/resume/lib/ops";
import type { Resume } from "@/features/resume/lib/schema";
import { useStudioStore } from "@/features/resume/lib/store/resume-store";
import { ResumeThumbnail } from "../resume-thumbnail";
import { Looks } from "./looks";

// The person's own words in every format, so a look is chosen by seeing it. Opens the download step, where the plan applies.
export function OtherLooks({ resume }: { resume: Resume }) {
  const { library } = useMessages("dashboard");
  const router = useRouter();
  const title = resumeTitle(resume);
  return (
    <Looks
      id="other-looks"
      title={library.looksTitle}
      lead={fmt(library.looksText, { title })}
      now={templateOf(resume)}
      label={(name) => fmt(library.useLook, { title, name })}
      onPick={(id) => {
        openFormat(useStudioStore.getState(), id, resume.id);
        router.push(ROUTES.studio);
      }}
      picture={(id, className) => (
        <ResumeThumbnail resume={resume} template={id} className={className} />
      )}
    />
  );
}
