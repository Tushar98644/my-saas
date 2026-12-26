"use client";

import type { RefObject } from "react";
import { TabPanel } from "@/components/ui/tabs";
import type { Format } from "@/i18n/intl";
import type { MatchCheckMessages } from "@/features/match-check/lib/copy";
import { formatBytes } from "@/components/ui/file-check";
import { TEXT_LIMITS, UPLOAD_LIMITS } from "@/config/plans";
import { UPLOAD_ACCEPT } from "@/features/studio/components/upload/upload-handoff";
import { PasteText } from "@/features/tools/components/shared/paste-box";
import { UploadArea } from "@/features/tools/components/shared/upload-box";
import { fmt } from "@/i18n/format";
import { InputCard } from "./input-head";
import type { ResumeMode } from "./inputs";
import type { ResumeFile } from "./resume-file";

export type ResumeCardProps = {
  mode: ResumeMode;
  onModeChange: (mode: ResumeMode) => void;
  text: string;
  onTextChange: (text: string) => void;
  // The box holds the resume kept from the last check: its foot says so, and Clear removes the copy.
  kept: boolean;
  onClear: () => void;
  error: string | null;
  textRef: RefObject<HTMLTextAreaElement | null>;
  uploadRef: RefObject<HTMLDivElement | null>;
  upload: ResumeFile;
  onFile: (file: File) => void;
  onReject: (message: string) => void;
  onFocus: () => void;
  t: MatchCheckMessages;
  format: Format;
};

export function ResumeCard({
  mode,
  onModeChange,
  text,
  onTextChange,
  kept,
  onClear,
  error,
  textRef,
  uploadRef,
  upload,
  onFile,
  onReject,
  onFocus,
  t,
  format,
}: ResumeCardProps) {
  return (
    <InputCard
      title={t.resume.title}
      label={t.resume.tabs}
      tabs={[
        { value: "paste", text: t.pasteText },
        { value: "upload", text: t.resume.upload, warm: () => void import("@/lib/api/tools") },
      ]}
      invalid={Boolean(error) || (mode === "upload" && upload.status === "failed")}
      value={mode}
      onValueChange={(value) => onModeChange(value === "upload" ? "upload" : "paste")}
      onDragEnter={(event) => {
        if (mode === "paste" && event.dataTransfer.types.includes("Files")) onModeChange("upload");
      }}
    >
      <TabPanel value="paste" tabIndex={-1} className="flex flex-1 flex-col">
        <PasteText
          ref={textRef}
          label={t.resume.label}
          hint={kept ? t.resume.kept : t.resume.hint}
          error={error}
          value={text}
          count={kept ? 0 : undefined}
          onClear={onClear}
          max={TEXT_LIMITS.resumeChars}
          format={format}
          spellCheck={false}
          placeholder={t.resume.placeholder}
          onFocus={onFocus}
          onText={onTextChange}
        />
      </TabPanel>
      <TabPanel value="upload" tabIndex={-1} className="flex flex-1 flex-col">
        <UploadArea
          ref={uploadRef}
          state={upload}
          words={t.upload}
          formats={fmt(t.upload.formats, { size: formatBytes(UPLOAD_LIMITS.maxBytes) })}
          error={error}
          accept={UPLOAD_ACCEPT}
          maxBytes={UPLOAD_LIMITS.maxBytes}
          onFile={onFile}
          onReject={onReject}
          format={format}
        />
      </TabPanel>
    </InputCard>
  );
}
