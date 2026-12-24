"use client";

import { useMemo } from "react";
import { ResumeThumbnail } from "@/features/dashboard/components/resume-thumbnail";
import type { Resume, TemplateId } from "@/features/resume/lib/schema";
import { inFormat } from "./apply-format";

export type OwnPageProps = { resume: Resume; id: TemplateId };

export function OwnPage({ resume, id }: OwnPageProps) {
  const shown = useMemo(() => inFormat(resume, id), [resume, id]);
  return <ResumeThumbnail resume={shown} className="absolute inset-0 size-full" />;
}
