"use client";

import { X } from "lucide-react";
import { useId, useLayoutEffect, useRef, type ReactNode, type SyntheticEvent } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { registerModalHost } from "./modal-stack";
import { useWordsOr } from "@/i18n/client";

export type DialogSize = "sm" | "md" | "lg";

export type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  illustration?: ReactNode;
  // A picture shown large: beside the words from lg, between them below, and full screen on phones.
  media?: ReactNode;
  size?: DialogSize;
  // The close button's name; pages without a provider pass their language's.
  closeLabel?: string;
  className?: string;
};

// No box-shadow: the <dialog> box cuts it off, so only its corners showed, as grey squares.
const PANEL = "relative isolate animate-pop overflow-hidden rounded-3xl bg-surface app:rounded-2xl";

const SIZES: Record<DialogSize, string> = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
};

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  illustration,
  media,
  size = "md",
  closeLabel,
  className,
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const pressStartedOnBackdrop = useRef(false);
  const titleId = useId();
  const descriptionId = useId();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (dialog.open) return;
      const opener = document.activeElement;
      openerRef.current = opener instanceof HTMLElement ? opener : null;
      dialog.showModal();
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
      return;
    }
    if (dialog.open) dialog.close();
    const opener = openerRef.current;
    openerRef.current = null;
    // Browsers that don't restore focus themselves leave it on <body>.
    const active = document.activeElement;
    if (opener?.isConnected && (!active || active === document.body)) opener.focus();
  }, [open]);

  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!open || !host) return;
    return registerModalHost(host);
  }, [open]);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  // Escape: the parent's state stays in charge, so stop the browser closing it itself.
  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    onOpenChange(false);
  }

  // The close event arrives a task later; skip it if the dialog was shown again meanwhile.
  function handleClose(event: SyntheticEvent<HTMLDialogElement>) {
    if (open && !event.currentTarget.open) onOpenChange(false);
  }

  const heading = (className?: string) => (
    <div className={cn("flex flex-col gap-1.5 pr-10", className)}>
      <h2
        id={titleId}
        className="font-sans text-lg/7 font-semibold text-ink app:text-xl/7 app:tracking-[-0.02em]"
      >
        {title}
      </h2>
      {description ? (
        <p id={descriptionId} className="text-sm/6 text-muted">
          {description}
        </p>
      ) : null}
    </div>
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={handleCancel}
      onClose={handleClose}
      onPointerDown={(event) => {
        pressStartedOnBackdrop.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        const onBackdrop = pressStartedOnBackdrop.current && event.target === event.currentTarget;
        pressStartedOnBackdrop.current = false;
        if (onBackdrop) onOpenChange(false);
      }}
      className={cn(
        "m-auto w-[calc(100%-2rem)] bg-transparent p-0 text-ink backdrop:backdrop-blur-[6px] app:backdrop:bg-[rgb(226_232_228/0.62)]",
        media
          ? "h-[min(calc(100dvh-2rem),60rem)] max-h-none max-w-[66rem] max-sm:m-0 max-sm:h-dvh max-sm:w-full max-sm:max-w-none"
          : cn("max-h-[calc(100dvh-2rem)]", SIZES[size]),
      )}
    >
      {open && media ? (
        <div
          className={cn(
            PANEL,
            "grid h-full grid-rows-[auto_minmax(0,1fr)_auto_auto] [grid-template-areas:'head'_'media'_'body'_'foot'] max-sm:rounded-none lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[auto_minmax(0,1fr)_auto] lg:[grid-template-areas:'media_head'_'media_body'_'media_foot'] max-sm:app:rounded-none",
            className,
          )}
        >
          {heading("pt-5 pr-16 pb-4 pl-5 [grid-area:head] sm:pt-6 sm:pl-7 lg:pt-7")}
          <div className="relative min-h-0 min-w-0 [grid-area:media]">{media}</div>
          {children ? (
            <div className="min-h-0 overflow-y-auto px-5 py-3 [grid-area:body] sm:px-7 lg:py-1">
              {children}
            </div>
          ) : null}
          {footer ? (
            <div className="flex flex-wrap items-center justify-end gap-2 rounded-b-3xl border-t border-border bg-(--surface-2) px-5 py-3 [grid-area:foot] max-sm:rounded-none sm:px-7 sm:py-4 app:rounded-b-2xl max-sm:app:rounded-none">
              {footer}
            </div>
          ) : null}
          <CloseButton label={closeLabel} onClose={() => onOpenChange(false)} />
        </div>
      ) : open ? (
        <div
          className={cn(
            PANEL,
            "flex max-h-[calc(100dvh-2rem)] flex-col gap-4 p-6 sm:p-8 app:gap-5 app:p-7",
            className,
          )}
        >
          {heading()}
          {illustration ? <div>{illustration}</div> : null}
          {children ? (
            <div className="-mx-6 -my-1 min-h-0 flex-1 overflow-y-auto px-6 py-1 sm:-mx-8 sm:px-8 app:-mx-7 app:px-7">
              {children}
            </div>
          ) : null}
          {footer ? (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end app:-mx-7 app:-mb-7 app:rounded-b-2xl app:border-t app:border-border app:bg-(--surface-2) app:px-7 app:py-4">
              {footer}
            </div>
          ) : null}
          {/* Last in the DOM so opening focuses the first field, not the close button. */}
          <CloseButton label={closeLabel} onClose={() => onOpenChange(false)} />
        </div>
      ) : null}
      <div ref={hostRef} />
    </dialog>
  );
}

// Read only while open, so a closed dialog on a page without a provider needs no words.
function CloseButton({ label, onClose }: { label?: string; onClose: () => void }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={useWordsOr("ui")(label, (ui) => ui.close)}
      onClick={onClose}
      className="absolute top-3 right-3 text-muted hover:text-ink sm:top-4 sm:right-4"
    >
      <X className="size-5" />
    </Button>
  );
}
