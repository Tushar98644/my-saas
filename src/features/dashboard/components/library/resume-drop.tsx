"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type DragEvent } from "react";
import { ROUTES } from "@/components/site/routes";
import { UPLOAD_ACCEPT } from "@/features/studio/components/upload/upload-handoff";
import { formatBytes } from "@/components/ui/file-check";
import { UPLOAD_LIMITS } from "@/config/plans";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { carriesFiles, droppedResume } from "../drop-upload";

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
      const { openStudioWithFile } = await import("@/features/match-check/components/open-studio");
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
    <div className="grid gap-3 self-stretch">
      <label
        className="group relative grid min-h-[324px] cursor-pointer content-center justify-items-center gap-1.5 rounded-[20px]! border-2 border-dashed border-(--paint-sky) bg-white px-6 py-9 text-center [transition:border-color_0.15s] hover:border-(--paint-blue) data-busy:cursor-default data-over:border-solid data-over:border-(--paint-blue) max-sm:min-h-[250px] max-sm:px-[18px] max-sm:py-7"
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
          className="peer sr-only"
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
        <strong
          data-app-title=""
          className="text-[34px] leading-[1.12] text-balance text-(--ink) max-sm:text-[29px]"
        >
          {opening ? (
            t.start.opening
          ) : (
            <>
              <span className="max-sm:hidden pointer-coarse:hidden">{t.start.dropTitle}</span>
              <span className="hidden max-sm:inline pointer-coarse:inline">
                {t.start.touchTitle}
              </span>
            </>
          )}
        </strong>
        <small className="max-w-full text-[15.5px] leading-normal wrap-anywhere text-(--ink-2)">
          {opening ?? fmt(t.start.types, { size: formatBytes(UPLOAD_LIMITS.maxBytes) })}
        </small>
        {opening ? (
          <span
            className="relative mt-6 h-1.5 w-50 overflow-hidden rounded-full bg-(--paint-blue-soft) after:absolute after:inset-y-0 after:left-0 after:w-2/5 after:rounded-full after:bg-(--paint-blue) motion-safe:after:animate-along"
            aria-hidden
          />
        ) : (
          <span className="mt-[18px] inline-flex h-[50px] items-center rounded-full bg-neutral-950 px-7 text-[16px] font-medium text-white group-hover:bg-neutral-800 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-(--paint-blue)">
            {t.start.choose}
          </span>
        )}
      </label>
      <p role="status" className="sr-only">
        {opening ? t.start.opening : ""}
      </p>
      {problem ? (
        <p
          id="resume-drop-problem"
          role="alert"
          className="rounded-[14px] bg-(--paint-coral-soft) px-[18px] py-[13px] text-[15px] leading-normal text-(--paint-coral-ink)"
        >
          {problem}
        </p>
      ) : null}
    </div>
  );
}
