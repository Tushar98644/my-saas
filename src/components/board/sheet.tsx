"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import s from "./board.module.css";

// Below this width the board is one column: the menu, filters and an open job move into sheets.
export const NARROW = "(max-width: 1100px)";

export function useNarrow(): boolean {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(NARROW);
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return narrow;
}

// A modal sheet on the native <dialog>: focus stays inside, Escape closes, the page behind does not scroll.
// "side" slides in from the right (full width on a phone); "full" covers the screen.
export function Sheet({
  open,
  onClose,
  label,
  kind = "side",
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  kind?: "side" | "full";
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      const root = document.documentElement;
      const before = root.style.overflow;
      root.style.overflow = "hidden";
      return () => {
        root.style.overflow = before;
        if (el.open) el.close();
      };
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={cn(s.sheet, kind === "full" ? s.sheetFull : s.sheetSide, className)}
      onCancel={(e) => {
        e.preventDefault();
        close.current();
      }}
      onClick={(e) => {
        // A click on the backdrop (the dialog box itself, outside its content) closes a side sheet.
        if (kind === "side" && e.target === e.currentTarget) close.current();
      }}
    >
      {open ? children : null}
    </dialog>
  );
}

export function CloseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
      <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
