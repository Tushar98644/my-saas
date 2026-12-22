"use client";

import type { ReactNode, RefObject } from "react";
import { Field } from "@/components/ui/field";
import { TabPanel, Tabs } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { Format } from "@/i18n/intl";
import type { MatchCheckMessages } from "@/features/match-check/lib/copy";
import { formatBytes } from "@/components/ui/file-check";
import { UPLOAD_LIMITS } from "@/config/plans";
import { UPLOAD_ACCEPT } from "@/features/studio/components/upload/upload-handoff";
import { UploadBox } from "@/features/tools/components/shared/upload-box";
import { WORK_BOX } from "@/features/tools/components/shared/workbench";
import { fmt } from "@/i18n/format";
import { InputHead } from "./input-head";
import type { ResumeMode } from "./inputs";
import type { ResumeFile } from "./resume-file";

export type ResumeCardProps = {
  mode: ResumeMode;
  onModeChange: (mode: ResumeMode) => void;
  text: string;
  onTextChange: (text: string) => void;
  error: string | null;
  hint: ReactNode;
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
  error,
  hint,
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
    <Tabs
      value={mode}
      onValueChange={(value) => onModeChange(value === "upload" ? "upload" : "paste")}
      className="min-w-0 gap-3"
    >
      <InputHead
        title={t.resume.title}
        label={t.resume.tabs}
        tabs={[
          { value: "paste", text: t.pasteText },
          { value: "upload", text: t.resume.upload, warm: () => void import("@/lib/api/client") },
        ]}
      />
      <TabPanel value="paste" tabIndex={-1}>
        <Field label={t.resume.label} hideLabel error={error} hint={error ? null : hint}>
          <Textarea
            ref={textRef}
            value={text}
            spellCheck={false}
            placeholder={t.resume.placeholder}
            className={WORK_BOX}
            onFocus={onFocus}
            onChange={(event) => onTextChange(event.target.value)}
          />
        </Field>
      </TabPanel>
      <TabPanel value="upload" tabIndex={-1}>
        <UploadBox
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
    </Tabs>
  );
}
