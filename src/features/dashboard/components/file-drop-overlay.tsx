"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { ROUTES } from "@/components/site/routes";
import { toast } from "@/components/ui/toast";
import { useMessages } from "@/i18n/client";
import { carriesFiles, dropHint, droppedResume } from "./drop-upload";

// A modal dialog makes the page under it inert, so a drop there is refused instead of taken.
const dialogOpen = () => document.querySelector("dialog[open]") !== null;

export function FileDropOverlay() {
  const t = useMessages("dashboard");
  const { fileCheck } = useMessages("ui");
  const router = useRouter();
  const [shown, setShown] = useState(false);
  // Stays up from the drop until the studio replaces the page, so the drop is seen to work.
  const [opening, setOpening] = useState<string | null>(null);

  const take = useEffectEvent(async (files: File[]) => {
    const dropped = droppedResume(files, t, fileCheck);
    if (dropped.problem !== null) {
      toast({ title: t.errors.cantUseFile, description: dropped.problem, variant: "error" });
      return;
    }
    const { file } = dropped;
    // At Free's limit, "Replace it" in the upgrade prompt runs this again.
    const open = async (): Promise<void> => {
      setOpening(file.name);
      try {
        // The hand-off loads with the first drop, not with the page.
        const { openStudioWithFile } =
          await import("@/features/match-check/components/open-studio");
        if (await openStudioWithFile(file, () => void open())) {
          router.push(ROUTES.studio);
          return;
        }
      } catch {
        toast({
          title: t.errors.cantOpenStudio,
          description: t.errors.generic,
          variant: "error",
        });
      }
      setOpening(null);
    };
    await open();
  });

  useEffect(() => {
    // dragenter and dragleave fire for every element crossed, so count them instead of toggling.
    let depth = 0;
    let claimed = false;
    let internal = false;
    const external = (event: DragEvent) => !internal && carriesFiles(event.dataTransfer);
    const reset = () => {
      depth = 0;
      claimed = false;
      setShown(false);
    };
    const onStart = () => {
      internal = true;
    };
    const onEnter = (event: DragEvent) => {
      if (!external(event)) return;
      depth += 1;
      event.preventDefault();
    };
    // Runs after React's handlers, so a drop zone on the page that took the drag has prevented it.
    const onOver = (event: DragEvent) => {
      if (!external(event)) return;
      claimed = event.defaultPrevented;
      if (claimed) {
        setShown(false);
        return;
      }
      // Without this the browser leaves the app to open the file.
      event.preventDefault();
      const refused = dialogOpen();
      if (event.dataTransfer) event.dataTransfer.dropEffect = refused ? "none" : "copy";
      setShown(!refused);
    };
    const onLeave = (event: DragEvent) => {
      if (!external(event)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) reset();
    };
    const onDrop = (event: DragEvent) => {
      if (!external(event)) {
        internal = false;
        return;
      }
      const theirs = claimed;
      reset();
      if (theirs) return;
      event.preventDefault();
      if (dialogOpen() || !event.dataTransfer) return;
      void take(Array.from(event.dataTransfer.files));
    };
    const onEnd = () => {
      internal = false;
      reset();
    };
    document.addEventListener("dragstart", onStart);
    document.addEventListener("dragenter", onEnter);
    document.addEventListener("dragover", onOver);
    document.addEventListener("dragleave", onLeave);
    document.addEventListener("drop", onDrop);
    document.addEventListener("dragend", onEnd);
    return () => {
      document.removeEventListener("dragstart", onStart);
      document.removeEventListener("dragenter", onEnter);
      document.removeEventListener("dragover", onOver);
      document.removeEventListener("dragleave", onLeave);
      document.removeEventListener("drop", onDrop);
      document.removeEventListener("dragend", onEnd);
    };
  }, []);

  if (!shown && opening === null) return null;
  return (
    <div
      aria-hidden={opening === null}
      className="pointer-events-none fixed inset-0 z-50 flex bg-(--page) p-7"
    >
      <div className="grid flex-1 content-center justify-items-center gap-2 rounded-[24px] border-2 border-dashed border-(--paint-blue) bg-white p-6 text-center">
        <strong
          role={opening ? "status" : undefined}
          className="font-[family-name:var(--font-board-title),Georgia,serif] text-[42px] leading-[1.1] font-normal tracking-[-0.01em] text-(--ink)"
        >
          {opening ? t.start.opening : t.drop.title}
        </strong>
        <p className="max-w-[44ch] text-[16px] leading-normal text-(--ink-2)">
          {opening ?? dropHint(t)}
        </p>
      </div>
    </div>
  );
}
