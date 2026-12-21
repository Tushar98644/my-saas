"use client";

import { ImageOff } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Lazy, lazyComponent } from "@/components/ui/lazy";
import { Skeleton } from "@/components/ui/skeleton";
import type { TemplateInfo } from "@/features/resume/lib/pdf/templates";
import type { Resume } from "@/features/resume/lib/schema";
import { cn } from "@/lib/utils";
import { CARD_SIZES, useImageTries, type ImageWords } from "./format-image";
import { cardSource, previewSrc } from "./format-image-sources";

export const ownPageLoader = lazyComponent(() =>
  import("./format-own-page").then((module) => module.OwnPage),
);

export type SamplePageWords = ImageWords & { softOnly: string };

export type SamplePageProps = {
  info: TemplateInfo;
  alt: string;
  words: SamplePageWords;
  onReady?: () => void;
};

type Soft = { round: number; state: "loading" | "loaded" | "failed" };

// The card's copy shows at once, scaled up; the sharp page fades in over it once it has loaded.
export function SamplePage({ info, alt, words, onReady }: SamplePageProps) {
  const { tried, failedAt, retry } = useImageTries();
  const [soft, setSoft] = useState<Soft>({ round: 0, state: "loading" });
  const [sharp, setSharp] = useState<string | null>(null);
  const src = previewSrc(info.id, tried);
  const softSource = cardSource(info.id, { attempt: 0, round: tried.round });
  const softState = soft.round === tried.round ? soft.state : "loading";
  const shown = src !== null && sharp === src;
  const showing = shown || softState === "loaded";
  const lost = src === null && softState === "failed";

  return (
    <>
      <div
        role={lost ? undefined : "img"}
        aria-label={lost ? undefined : alt}
        className="absolute inset-0 overflow-hidden bg-surface"
      >
        {showing || lost ? null : <Skeleton className="absolute inset-0 rounded-none" />}
        {softSource && softState !== "failed" ? (
          // eslint-disable-next-line @next/next/no-img-element -- the card's own file, already in the cache
          <img
            key={softSource.src}
            src={softSource.src}
            srcSet={softSource.srcSet}
            sizes={CARD_SIZES}
            alt=""
            onLoad={() => setSoft({ round: tried.round, state: "loaded" })}
            onError={() => setSoft({ round: tried.round, state: "failed" })}
            className="absolute inset-0 size-full"
          />
        ) : null}
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element -- pre-sized WebP with its own fallbacks
          <img
            key={src}
            src={src}
            alt=""
            decoding="async"
            onLoad={() => {
              setSharp(src);
              onReady?.();
            }}
            onError={() => failedAt(tried)}
            className={cn(
              "absolute inset-0 size-full transition-opacity duration-300 motion-reduce:transition-none",
              shown ? "opacity-100" : "opacity-0",
            )}
          />
        ) : null}
      </div>
      {lost ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface px-6 text-center">
          <span className="flex size-10 items-center justify-center rounded-full bg-surface-muted">
            <ImageOff aria-hidden className="size-5 text-subtle" />
          </span>
          <p className="text-sm/6 text-pretty text-muted">{words.failed}</p>
          <Button size="sm" variant="secondary" onClick={retry}>
            {words.tryAgain}
          </Button>
        </div>
      ) : src === null ? (
        <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-xl bg-surface/95 py-2 pr-2 pl-3 shadow-control ring-1 ring-ink/5">
          <p className="text-sm/5 text-pretty text-ink">{words.softOnly}</p>
          <Button size="sm" variant="secondary" onClick={retry}>
            {words.tryAgain}
          </Button>
        </div>
      ) : null}
    </>
  );
}

export type OwnPreviewPageProps = { info: TemplateInfo; resume: Resume; alt: string };

function ownPageReady(): boolean {
  return ownPageLoader.getState().status === "ready";
}

export function OwnPreviewPage({ info, resume, alt }: OwnPreviewPageProps) {
  const ready = useSyncExternalStore(ownPageLoader.subscribe, ownPageReady, () => false);
  return (
    <div role="img" aria-label={alt} className="absolute inset-0 overflow-hidden bg-surface">
      {ready ? null : <Skeleton className="absolute inset-0 rounded-none" />}
      <Lazy loader={ownPageLoader} wanted props={{ resume, id: info.id }} />
    </div>
  );
}
