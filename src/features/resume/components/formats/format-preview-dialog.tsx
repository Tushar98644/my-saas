"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState, type PointerEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { preload } from "@/components/ui/lazy";
import { ProMark } from "@/components/ui/pro-mark";
import { useWordsOr } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { Messages } from "@/i18n/messages";
import type { TemplateInfo } from "@/features/resume/lib/pdf/templates";
import type { Resume, TemplateId } from "@/features/resume/lib/schema";
import { cn } from "@/lib/utils";
import { preloadFormatPreview } from "./format-image";
import { OwnPreviewPage, ownPageLoader, SamplePage } from "./format-preview-page";

export type GalleryWords = Messages["formats"]["gallery"];

type View = "sample" | "yours";

const SWIPE_PX = 48;

export type FormatPreviewDialogProps = {
  info: TemplateInfo | null;
  pro?: boolean;
  onClose: () => void;
  // The formats in page order and how to show another, for the arrows, ←/→ and swipes.
  order?: readonly TemplateId[];
  onShow?: (id: TemplateId) => void;
  actionLabel: string;
  ready: boolean;
  opening?: boolean;
  onUse: (info: TemplateInfo) => void;
  // Someone's own resume, drawn in the format when they pick "Your resume".
  resume?: Resume | null;
  // Pages without a provider pass these; the image's takes {name}.
  closeLabel?: string;
  imageAlt?: string;
  description?: string;
  proLabel?: string;
  gallery?: GalleryWords;
};

function typingIn(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
  );
}

export function FormatPreviewDialog({
  info,
  pro = false,
  onClose,
  order,
  onShow,
  actionLabel,
  ready,
  opening = false,
  onUse,
  resume = null,
  closeLabel,
  imageAlt,
  description,
  proLabel,
  gallery,
}: FormatPreviewDialogProps) {
  const formats = useWordsOr("formats");
  const [view, setView] = useState<View>("sample");
  const stage = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null);
  const close = info ? formats(closeLabel, (words) => words.gallery.close) : closeLabel;
  const count = order?.length ?? 0;
  const at = info && order ? order.indexOf(info.id) : -1;
  const steps = onShow !== undefined && order !== undefined && count > 1 && at >= 0;
  const neighbour = (by: number) => (steps ? order[(at + by + count) % count] : undefined);
  const before = neighbour(-1);
  const after = neighbour(1);
  const own = view === "yours" && resume !== null;

  const step = (by: number) => {
    const id = neighbour(by);
    if (id) onShow?.(id);
  };

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    // Not while typing, or while another dialog sits on top of this one.
    const host = event.target instanceof Element ? event.target.closest("dialog") : null;
    if (typingIn(event.target) || (host && host !== stage.current?.closest("dialog"))) return;
    event.preventDefault();
    step(event.key === "ArrowLeft" ? -1 : 1);
  });

  useEffect(() => {
    if (!steps) return;
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [steps]);

  const preloadNeighbours = () => {
    if (before) preloadFormatPreview(before);
    if (after) preloadFormatPreview(after);
  };

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    swipe.current =
      event.pointerType === "touch"
        ? { id: event.pointerId, x: event.clientX, y: event.clientY }
        : null;
  }

  function endSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = swipe.current;
    swipe.current = null;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > 1.5 * Math.abs(dy)) step(dx < 0 ? 1 : -1);
  }

  const t = info ? formats(gallery, (words) => words.gallery) : null;

  return (
    <Dialog
      open={info !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      closeLabel={close}
      title={
        <span className="flex items-center gap-2">
          {info?.name}
          {pro ? <ProMark label={proLabel} /> : null}
        </span>
      }
      description={
        info ? formats(description, (words) => words.templates[info.id].description) : undefined
      }
      media={
        info && t ? (
          <div
            ref={stage}
            onPointerDown={steps ? startSwipe : undefined}
            onPointerUp={steps ? endSwipe : undefined}
            onPointerCancel={() => {
              swipe.current = null;
            }}
            className="art-panel relative size-full touch-pan-y p-4 tint-sky sm:p-6 lg:p-8"
          >
            <div className="[container-type:size] flex size-full items-center justify-center">
              <div className="relative aspect-[1200/1553] w-[min(100cqw,calc(100cqh*1200/1553))] shadow-page">
                {own ? (
                  <OwnPreviewPage
                    key={info.id}
                    info={info}
                    resume={resume}
                    alt={fmt(t.yoursAlt, { name: info.name })}
                  />
                ) : (
                  <SamplePage
                    key={info.id}
                    info={info}
                    alt={fmt(
                      formats(imageAlt, (words) => words.gallery.alt),
                      { name: info.name },
                    )}
                    words={t}
                    onReady={preloadNeighbours}
                  />
                )}
              </div>
            </div>
          </div>
        ) : null
      }
      footer={
        info ? (
          <>
            <Button variant="ghost" onClick={onClose}>
              {close}
            </Button>
            <Button
              onClick={() => onUse(info)}
              disabled={!ready}
              loading={opening}
              data-autofocus
              className="max-sm:flex-1 lg:flex-1"
            >
              {actionLabel}
            </Button>
          </>
        ) : null
      }
    >
      {info && t && (resume || steps) ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 lg:flex-col lg:items-stretch">
          {resume ? (
            <div
              role="group"
              aria-label={t.show}
              className="grid grid-cols-2 gap-1 rounded-xl bg-surface-muted p-1"
            >
              {(["sample", "yours"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={view === option}
                  onClick={() => setView(option)}
                  onPointerEnter={option === "yours" ? () => preload(ownPageLoader) : undefined}
                  onFocus={option === "yours" ? () => preload(ownPageLoader) : undefined}
                  className="h-9 rounded-lg px-3 text-sm font-medium whitespace-nowrap text-muted -outline-offset-2 transition-[color,background-color,box-shadow] duration-200 hover:bg-surface/50 hover:text-ink aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-control aria-pressed:ring-1 aria-pressed:ring-ink/5 pointer-coarse:h-10"
                >
                  {option === "sample" ? t.sample : t.yours}
                </button>
              ))}
            </div>
          ) : null}
          {steps ? (
            <div className={cn("flex items-center gap-1", !resume && "max-lg:ml-auto")}>
              <Button
                variant="secondary"
                size="icon-sm"
                aria-label={t.previous}
                onClick={() => step(-1)}
                onPointerEnter={() => before && preloadFormatPreview(before)}
              >
                <ChevronLeft aria-hidden />
              </Button>
              <p
                aria-live="polite"
                className="min-w-16 flex-1 text-center text-sm/5 text-muted tabular-nums"
              >
                <span className="sr-only">{info.name}, </span>
                {fmt(t.position, { at: at + 1, count })}
              </p>
              <Button
                variant="secondary"
                size="icon-sm"
                aria-label={t.next}
                onClick={() => step(1)}
                onPointerEnter={() => after && preloadFormatPreview(after)}
              >
                <ChevronRight aria-hidden />
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </Dialog>
  );
}
