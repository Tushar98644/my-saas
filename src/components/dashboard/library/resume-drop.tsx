"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type DragEvent } from "react";
import { ROUTES } from "@/components/site/routes";
import { UPLOAD_ACCEPT } from "@/components/studio/upload/upload-handoff";
import { formatBytes } from "@/components/ui/file-check";
import { UPLOAD_LIMITS } from "@/config/plans";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { carriesFiles, droppedResume } from "../drop-upload";
import s from "./start.module.css";

// The big place to add a resume. It's the file input's own label, so a click anywhere, Space or Enter opens the
// picker; a file dropped beside it lands in the page's drop-anywhere overlay instead (file-drop-overlay.tsx).
export function ResumeDrop() {
  const t = useMessages("dashboard");
  const { fileCheck } = useMessages("ui");
  const router = useRouter();
  // dragenter and dragleave fire for every child too, so they're counted.
  const depth = useRef(0);
  const [over, setOver] = useState(false);
  const [opening, setOpening] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  async function take(files: File[]) {
    if (opening) return;
    const given = droppedResume(files, t, fileCheck);
    setProblem(given.problem);
    if (given.problem !== null) return;
    const { file } = given;
    setOpening(file.name);
    try {
      // The hand-off loads with the first file, not with the page.
      const { openStudioWithFile } = await import("@/components/match-check/open-studio");
      if (await openStudioWithFile(file, () => void take([file]))) {
        router.push(ROUTES.studio);
        return;
      }
    } catch {
      setProblem(`${t.errors.cantOpenStudio}. ${t.errors.tryLater}`);
    }
    setOpening(null);
  }

  const dragging = (event: DragEvent) => carriesFiles(event.dataTransfer);
  return (
    <div className={s.dropSide}>
      <label
        className={s.drop}
        data-over={over || undefined}
        data-busy={opening !== null || undefined}
        onDragEnter={(event) => {
          if (!dragging(event)) return;
          event.preventDefault();
          depth.current += 1;
          setOver(true);
        }}
        onDragOver={(event) => {
          if (!dragging(event)) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
        }}
        onDragLeave={(event) => {
          if (!dragging(event)) return;
          depth.current = Math.max(0, depth.current - 1);
          if (depth.current === 0) setOver(false);
        }}
        onDrop={(event) => {
          if (!dragging(event)) return;
          event.preventDefault();
          depth.current = 0;
          setOver(false);
          void take(Array.from(event.dataTransfer.files));
        }}
      >
        <input
          type="file"
          accept={UPLOAD_ACCEPT}
          aria-label={t.upload.label}
          aria-describedby={problem ? "resume-drop-problem" : undefined}
          disabled={opening !== null}
          onChange={(event) => {
            const files = Array.from(event.currentTarget.files ?? []);
            // Lets the same file be picked again after a problem.
            event.currentTarget.value = "";
            if (files.length > 0) void take(files);
          }}
        />
        <strong data-app-title="">
          {opening ? (
            t.start.opening
          ) : (
            <>
              <span className={s.mouse}>{t.start.dropTitle}</span>
              <span className={s.touch}>{t.start.touchTitle}</span>
            </>
          )}
        </strong>
        <small>
          {opening ?? fmt(t.start.types, { size: formatBytes(UPLOAD_LIMITS.maxBytes) })}
        </small>
        {opening ? (
          <span className={s.bar} aria-hidden />
        ) : (
          <span className={s.choose}>{t.start.choose}</span>
        )}
      </label>
      <p role="status" className="sr-only">
        {opening ? t.start.opening : ""}
      </p>
      {problem ? (
        <p id="resume-drop-problem" role="alert" className={s.problem}>
          {problem}
        </p>
      ) : null}
    </div>
  );
}
