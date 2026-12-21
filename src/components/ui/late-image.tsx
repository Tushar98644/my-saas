"use client";

import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { whenUsed } from "./lazy";

// A browser fetches a loading="lazy" picture 1,250px before it shows, so a page's first load has those of two screens
// below. These wait until they are in view, and once the page is used until they are nearly.
const AHEAD = "800px";
const WAITING = "img[data-src]:not([src])";
let used = false;
let watch: IntersectionObserver | null = null;

const watching = (margin: string) =>
  new IntersectionObserver(
    (seen, observer) => {
      for (const { isIntersecting, target } of seen) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        const { src, srcset, sharp } = (target as HTMLImageElement).dataset;
        if (srcset) (target as HTMLImageElement).srcset = srcset;
        (target as HTMLImageElement).src = (used && sharp) || src!;
      }
    },
    { rootMargin: margin, scrollMargin: margin },
  );

// Returns nothing to undo: Preact keeps one such function for all who share a ref, and an observer lets go of a picture
// that has left the page by itself.
function whenNear(image: HTMLImageElement | null) {
  if (!image) return;
  if (!watch) {
    watch = watching("0px");
    whenUsed(() => {
      used = true;
      for (const each of document.querySelectorAll<HTMLImageElement>("img[data-sharp][src]"))
        each.src = each.dataset.sharp!;
      watch!.disconnect();
      watch = watching(AHEAD);
      for (const each of document.querySelectorAll(WAITING)) watch.observe(each);
    });
  }
  watch.observe(image);
}

export function LateImage({
  src,
  srcSet,
  sharp,
  alt,
  className,
  ...props
}: Omit<ComponentProps<"img">, "ref" | "src" | "loading"> & {
  src: string;
  // The same picture in full, in place of `src` once the page is used.
  sharp?: string;
  alt: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- pictures already at their size
    <img
      key={src}
      ref={whenNear}
      data-src={src}
      data-srcset={srcSet}
      data-sharp={sharp === src ? undefined : sharp}
      alt={alt}
      decoding="async"
      // Without an address yet it would show as an empty frame.
      className={cn("not-[[src]]:invisible", className)}
      {...props}
    />
  );
}
