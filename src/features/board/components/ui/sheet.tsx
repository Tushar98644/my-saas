"use client";

import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import { useSettledValue } from "../search/use-settled";
import { cn } from "@/lib/utils";
import { btn, ICON_BUTTON } from "./ui";
import { useBoardWords } from "./words";

// Below this width the board is one column: the menu, filters and an open job move into sheets.
export const NARROW = "(max-width: 1100px)";

const watchWidth = (changed: () => void) => {
  const width = window.matchMedia(NARROW);
  width.addEventListener("change", changed);
  return () => width.removeEventListener("change", changed);
};
// The page's HTML is the wide one, whoever asks for it.
export const useNarrow = (): boolean =>
  useSyncExternalStore(
    watchWidth,
    () => window.matchMedia(NARROW).matches,
    () => false,
  );

const SHEET_OUT_MS = 180;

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
  // A side sheet slides out with what it held.
  const held = useSettledValue(open, kind === "side" ? SHEET_OUT_MS : 0);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  // Before the paint, so the movement that opens it (lib/smoothly.ts) sees it open.
  useLayoutEffect(() => {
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
      style={{ "--sheet-out": `${SHEET_OUT_MS}ms` } as CSSProperties}
      className={cn(
        "max-h-none max-w-none overscroll-contain bg-white font-board text-neutral-950 [&::backdrop]:bg-neutral-950/32",
        kind === "full"
          ? "fixed inset-0 h-dvh w-[100vw]"
          : "fixed inset-y-0 right-0 left-auto h-dvh w-[min(400px,100vw)] translate-x-full shadow-pop transition-[translate,display,overlay] [transition-behavior:allow-discrete] duration-(--sheet-out) ease-move backdrop:opacity-0 backdrop:transition-[opacity,display,overlay] backdrop:[transition-behavior:allow-discrete] backdrop:duration-(--sheet-out) open:translate-x-0 open:duration-240 open:backdrop:opacity-100 starting:open:translate-x-full starting:open:backdrop:opacity-0",
        className,
      )}
      onCancel={(e) => {
        e.preventDefault();
        close.current();
      }}
      onClick={(e) => {
        // A click on the backdrop (the dialog box itself, outside its content) closes a side sheet.
        if (kind === "side" && e.target === e.currentTarget) close.current();
      }}
    >
      {open || held ? children : null}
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

// The filters on a phone: a title, "Clear all" when something is on, the filters, and a button with the count.
export function FilterSheet({
  open,
  onClose,
  onClear,
  show,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onClear: (() => void) | null;
  show: string;
  children: ReactNode;
}) {
  const { t } = useBoardWords();
  return (
    <Sheet open={open} onClose={onClose} label={t.filters.title}>
      <div className="flex h-full flex-col">
        <div className="flex min-h-15 flex-none items-center gap-3 border-b border-rule pr-3 pl-5">
          <h2 className="mr-auto text-[17px] font-semibold tracking-[-0.01em]">
            {t.filters.title}
          </h2>
          {onClear ? (
            <button
              type="button"
              className="cursor-pointer px-2 text-[14px] font-medium text-pen-700"
              onClick={onClear}
            >
              {t.clearAll}
            </button>
          ) : null}
          <button
            type="button"
            className={ICON_BUTTON}
            onClick={onClose}
            aria-label={t.filters.close}
          >
            <CloseIcon />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-4 pb-6">
          {children}
        </div>
        <div className="flex-none border-t border-rule px-4 pt-3 pb-[calc(12px_+_env(safe-area-inset-bottom))]">
          <button type="button" className={btn("ink", "lg", "w-full")} onClick={onClose}>
            {show}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
