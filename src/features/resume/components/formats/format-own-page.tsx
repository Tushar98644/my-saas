"use client";

import { useMemo } from "react";
import { ResumeThumbnail } from "@/features/dashboard/components/resume-thumbnail";
import type { Resume, TemplateId } from "@/features/resume/lib/schema";
import { inFormat } from "./apply-format";

export type OwnPageProps = { resume: Resume; id: TemplateId };

// Drawn in HTML like the download step's format picker, so it needs no PDF render.
export function OwnPage({ resume, id }: OwnPageProps) {
  const shown = useMemo(() => inFormat(resume, id), [resume, id]);
  return <ResumeThumbnail resume={shown} className="absolute inset-0 size-full" />;
}
