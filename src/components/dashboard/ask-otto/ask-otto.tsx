"use client";

import { useId, useState } from "react";
import { OttoFaceMark } from "@/components/mascot/otto-face-mark";
import { lazyModule, preload, useLazy, useOpenedOnce } from "@/components/ui/lazy";
import { useMessages } from "@/i18n/client";

// The panel's code loads on first open (or on a hover or focus just before it).
const panelCode = lazyModule(() => import("./ask-otto-panel"));

// Bottom right, above the page and clear of the phone's home bar; the mobile bar is at the top.
// The sidebar's colour with a soft edge, so it stands apart from the white page without an ink outline.
export const ASK_BUTTON_CLASS =
  "fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 grid size-14 place-items-center rounded-full border border-border bg-surface-muted shadow-[var(--sh-2)] hover:border-border-control motion-safe:transition motion-safe:duration-150 motion-safe:hover:-translate-y-0.5 aria-expanded:border-border-control lg:right-6 lg:bottom-6";

export function AskOtto() {
  const words = useMessages("dashboard").ask;
  const [open, setOpen] = useState(false);
  const opened = useOpenedOnce(open);
  const code = useLazy(panelCode, opened);
  const panelId = useId();

  return (
    <>
      <button
        type="button"
        data-tour="dashboard-ask"
        aria-label={words.button}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((was) => !was)}
        onPointerEnter={() => preload(panelCode)}
        onFocus={() => preload(panelCode)}
        className={ASK_BUTTON_CLASS}
      >
        <OttoFaceMark size={40} />
      </button>
      {code ? <code.AskOttoPanel open={open} onOpenChange={setOpen} panelId={panelId} /> : null}
    </>
  );
}
