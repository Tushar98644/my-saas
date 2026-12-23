"use client";

import { ChevronDown, Copy, Download } from "lucide-react";
import { useState } from "react";
import { copyText } from "@/components/ui/copy-text";
import { downloadBlob } from "@/features/tailor/components/jump";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/components/ui/toast";
import { useMessages } from "@/i18n/client";
import { letterFileName } from "@/features/resume/lib/pdf/letter";
import { renderLetterPdf } from "@/features/resume/lib/pdf/render";
import type { Resume } from "@/features/resume/lib/schema";
import { usePageSize } from "./use-page-size";

export function useLetterDownload(
  resume: Resume,
  letter: string,
  company: string,
  failed: { title: string; description: string },
) {
  const [rendering, setRendering] = useState(false);
  const pageSize = usePageSize();

  async function download() {
    setRendering(true);
    try {
      const blob = await renderLetterPdf(resume, letter, { pageSize });
      downloadBlob(blob, letterFileName(resume.basics.name, company));
    } catch (error) {
      console.error("Letter PDF render failed", error);
      toast({ ...failed, variant: "error" });
    } finally {
      setRendering(false);
    }
  }

  return { rendering, download };
}

// The letter kept with a tailored copy.
export function useCopyLetter(resume: Resume) {
  const t = useMessages("studioDownload").letter;
  const letter = resume.tailor?.coverLetter?.trim() ?? "";
  const failed = { title: t.failed, description: t.failedNote };
  return { letter, ...useLetterDownload(resume, letter, resume.tailor?.company ?? "", failed) };
}

export function LetterCard({ resume }: { resume: Resume }) {
  const { letter, rendering, download } = useCopyLetter(resume);
  const t = useMessages("studioDownload").letter;
  if (!letter) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{t.title}</CardTitle>
        <CardDescription>{t.description}</CardDescription>
      </CardHeader>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" loading={rendering} onClick={() => void download()}>
          <Download />
          {t.download}
        </Button>
        <Button variant="ghost" onClick={() => void copyText(letter, "cover letter")}>
          <Copy />
          {t.copy}
        </Button>
      </div>
      <details className="group">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg text-sm font-medium text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
          <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
          {t.see}
        </summary>
        <p className="mt-2 text-sm/6 whitespace-pre-line text-ink">{letter}</p>
      </details>
    </Card>
  );
}
