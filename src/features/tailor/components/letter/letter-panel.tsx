"use client";

import { Copy, Download, FileText, RotateCcw } from "lucide-react";
import { useId } from "react";
import { OttoWorking } from "@/components/mascot/otto-working";
import { useLetterDownload } from "@/features/studio/components/download/letter-card";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { Textarea } from "@/components/ui/textarea";
import { copyText } from "@/components/ui/copy-text";
import { liveWarnings, warningIn } from "@/lib/ai/warning-text";
import { wordCount } from "@/lib/ai/writing-guards";
import { COVER_LETTER_CHARS, type Resume } from "@/features/resume/lib/schema";
import { DemoNote } from "@/features/studio/components/demo-note";
import type { SavedWriting } from "../session";
import type { Writing } from "./use-writing";

export type LetterPanelProps = {
  letter: SavedWriting | undefined;
  writing: Writing;
  pdfResume: Resume;
  company: string;
  onWrite: () => void;
  onEdit: (text: string) => void;
  onSettle: () => void;
};

export function LetterPanel({
  letter,
  writing,
  pdfResume,
  company,
  onWrite,
  onEdit,
  onSettle,
}: LetterPanelProps) {
  const headingId = useId();
  const busy = writing.busy === "letter";
  const warn = useMessages("otto").warnings;
  const checks = letter
    ? liveWarnings(letter.warnings, letter.text).map((item) => warningIn(item, warn))
    : [];
  const failed = writing.error?.task === "letter" ? writing.error.message : null;
  const t = useMessages("studioTailor").letter;
  const demoNote = useMessages("studio").demoNote;
  const { rendering, download } = useLetterDownload(pdfResume, letter?.text ?? "", company, {
    title: t.pdfFailed,
    description: t.pdfFailedNote,
  });

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 id={headingId} className="text-base/6 font-semibold text-ink">
          {t.title}
        </h3>
        {letter ? (
          <span className="text-sm text-subtle tabular-nums">
            {fmt(t.words, { count: wordCount(letter.text) })}
          </span>
        ) : null}
      </div>
      {letter ? null : <p className="text-sm text-muted">{t.about}</p>}
      {failed ? <Alert variant="error">{failed}</Alert> : null}
      {busy ? <OttoWorking task="letter" size="sm" /> : null}
      {letter ? (
        <>
          {letter.demo ? <DemoNote text={demoNote} /> : null}
          {checks.length ? (
            <Alert variant="warn" title={t.check}>
              <ul className="flex list-disc flex-col gap-1 pl-4">
                {checks.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </Alert>
          ) : null}
          <Textarea
            aria-labelledby={headingId}
            autoResize
            maxLength={COVER_LETTER_CHARS}
            value={letter.text}
            onChange={(event) => onEdit(event.target.value)}
            onBlur={onSettle}
            className="max-h-[70vh] text-base/7 sm:text-sm/6"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void copyText(letter.text, "cover letter")}
            >
              <Copy />
              {t.copy}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              loading={rendering}
              disabled={!letter.text.trim()}
              onClick={() => void download()}
            >
              <Download />
              {t.download}
            </Button>
            <Button size="sm" variant="ghost" loading={busy} onClick={onWrite}>
              <RotateCcw />
              {t.rewrite}
            </Button>
          </div>
        </>
      ) : (
        <Button variant="secondary" loading={busy} onClick={onWrite} className="self-start">
          <FileText />
          {t.write}
        </Button>
      )}
    </section>
  );
}
