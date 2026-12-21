"use client";

import { useState } from "react";
import { unlockProTool } from "@/features/account/components/upgrade/pro-tools";
import { downloadBlob } from "@/features/tailor/components/jump";
import { toast } from "@/components/ui/toast";
import { useMessages } from "@/i18n/client";
import { track } from "@/lib/analytics/client";
import type { PdfPageSize } from "@/features/resume/lib/pdf/page-size";
import type { Resume } from "@/features/resume/lib/schema";

export type WordDownload = { building: boolean; download: () => void };

export function useWordDownload(
  resume: Resume,
  pageSize: PdfPageSize,
  fileName: string,
): WordDownload {
  const [building, setBuilding] = useState(false);
  const t = useMessages("studioDownload").word;

  async function download() {
    if (building || !(await unlockProTool("word"))) return;
    setBuilding(true);
    try {
      const { buildResumeDocxBlob, docxFileName } = await import("@/features/resume/lib/docx");
      downloadBlob(await buildResumeDocxBlob(resume, { pageSize }), docxFileName(fileName));
      track("docx_downloaded");
    } catch (error) {
      console.error("Word export failed", error);
      toast({ title: t.failed, description: t.failedNote, variant: "error" });
    } finally {
      setBuilding(false);
    }
  }

  return { building, download: () => void download() };
}
