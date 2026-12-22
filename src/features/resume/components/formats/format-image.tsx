"use client";

import { ImageOff } from "lucide-react";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { LateImage } from "@/components/ui/late-image";
import { useWordsOr } from "@/i18n/client";
import type { TemplateInfo } from "@/features/resume/lib/pdf/templates";
import type { TemplateId } from "@/features/resume/lib/schema";
import { cn } from "@/lib/utils";
import {
  afterError,
  cardSource,
  FIRST_TRY,
  FORMAT_IMAGE_HEIGHT,
  FORMAT_IMAGE_WIDTH,
  formatImageSrc,
  loadedBroken,
  previewSrc,
  tryAgain,
  type ImageTry,
} from "./format-image-sources";

export const CARD_SIZES = "(min-width: 1280px) 18rem, (min-width: 640px) 45vw, 100vw";

const warmed = new Set<string>();

// Fetches the dialog's sharp page ahead, on intent, so opening or stepping shows it at once.
export function preloadFormatPreview(id: TemplateId): void {
  const src = previewSrc(id, FIRST_TRY);
  if (!src || typeof window === "undefined" || warmed.has(src)) return;
  warmed.add(src);
  const image = new Image();
  image.decoding = "async";
  image.onerror = () => warmed.delete(src);
  image.src = src;
}

export type ImageWords = { failed: string; tryAgain: string };

function useImageWords(given?: ImageWords): () => ImageWords {
  const formats = useWordsOr("formats");
  return () => formats(given, ({ gallery }) => gallery);
}

// Steps to the next try only for the request that failed, so a late or doubled error can't skip one.
export function useImageTries(): {
  tried: ImageTry;
  failedAt: (at: ImageTry) => void;
  retry: () => void;
} {
  const [tried, setTried] = useState(FIRST_TRY);
  const failedAt = useCallback(
    (at: ImageTry) => setTried((now) => (now === at ? afterError(now) : now)),
    [],
  );
  const retry = useCallback(() => setTried(tryAgain), []);
  return { tried, failedAt, retry };
}

export type FormatImageProps = {
  info: TemplateInfo;
  sizes: string;
  decoding?: "async" | "sync";
  // Fetched once it is nearly in view.
  late?: boolean;
  // The page's words for "Page 1 of a sample resume in the … format"; English where none are given.
  alt?: string;
  // Pages without a provider pass these.
  words?: ImageWords;
  className?: string;
};

export function FormatImage({
  info,
  sizes,
  decoding = "async",
  late,
  alt,
  words,
  className,
}: FormatImageProps) {
  const label = alt ?? `Page 1 of a sample resume in the ${info.name} format`;
  const { tried, failedAt, retry } = useImageTries();
  const wordsFor = useImageWords(words);
  const source = cardSource(info.id, tried);
  const failed = () => failedAt(tried);
  const watch = (image: HTMLImageElement | null) => {
    if (image && loadedBroken(image)) failed();
  };

  if (!source) {
    const t = wordsFor();
    return (
      <div
        data-format-failed=""
        className={cn(
          "relative z-10 flex aspect-[1200/1553] w-full flex-col items-center gap-2 bg-surface px-4 pt-7 text-center",
          className,
        )}
      >
        <ImageOff aria-hidden className="size-5 text-subtle" />
        <p className="text-sm/5 text-muted">{t.failed}</p>
        <Button size="sm" variant="secondary" onClick={retry}>
          {t.tryAgain}
        </Button>
      </div>
    );
  }
  const shown = {
    srcSet: source.srcSet,
    sizes: source.srcSet ? sizes : undefined,
    width: FORMAT_IMAGE_WIDTH,
    height: FORMAT_IMAGE_HEIGHT,
    decoding,
    alt: label,
    onError: failed,
    className: cn("h-auto w-full bg-surface", className),
  };
  // The small page first, the one drawn for sharp screens once the page is used.
  if (late)
    return (
      <LateImage
        {...shown}
        srcSet={undefined}
        src={tried === FIRST_TRY ? formatImageSrc(info.id, 400) : source.src}
        sharp={formatImageSrc(info.id, 800)}
      />
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element -- pre-sized WebP with its own fallbacks
    <img key={source.src} ref={watch} src={source.src} {...shown} alt={label} />
  );
}
