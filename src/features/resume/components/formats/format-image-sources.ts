import { picture } from "@/lib/assets/pictures";
import type { TemplateId } from "@/features/resume/lib/schema";

export const FORMAT_IMAGE_WIDTH = 1200;
export const FORMAT_IMAGE_HEIGHT = 1553;
const WIDTHS = [400, 600, 800] as const;
const FALLBACK_WIDTH = 800;
// Bump after scripts/assets/render-format-previews.tsx redraws the files: browsers keep them a week.
const VERSION = 3;

// Each picture gets three tries: the file, the same file past any cache, then a smaller file.
const TRIES = 3;

export type ImageTry = { attempt: number; round: number };

export const FIRST_TRY: ImageTry = { attempt: 0, round: 0 };

export function afterError(tried: ImageTry): ImageTry {
  return { ...tried, attempt: tried.attempt + 1 };
}

export function tryAgain(tried: ImageTry): ImageTry {
  return { attempt: 0, round: tried.round + 1 };
}

function gaveUp(tried: ImageTry): boolean {
  return tried.attempt >= TRIES;
}

// A file asked for again gets a query no earlier request used, so no cache hands back the failure.
function retryTag({ attempt, round }: ImageTry): number {
  if (attempt === 1) return round * TRIES + 1;
  return round === 0 ? 0 : round * TRIES + attempt;
}

export function formatImageSrc(id: TemplateId, width: number, retry = 0): string {
  return picture(`/formats/${id}-${width}.avif?v=${VERSION}${retry ? `&retry=${retry}` : ""}`);
}

// Not the dialog's 1200: a phone with three dots a pixel would take it for a card 280 px wide.
function srcSetOf(id: TemplateId, retry: number): string {
  return WIDTHS.map((width) => `${formatImageSrc(id, width, retry)} ${width}w`).join(", ");
}

// The dialog's sharp page: 1200 px covers its largest size on a 2x screen.
export function previewSrc(id: TemplateId, tried: ImageTry): string | null {
  if (gaveUp(tried)) return null;
  const width = tried.attempt === TRIES - 1 ? FALLBACK_WIDTH : FORMAT_IMAGE_WIDTH;
  return formatImageSrc(id, width, retryTag(tried));
}

export type CardSource = { src: string; srcSet?: string };

export function cardSource(id: TemplateId, tried: ImageTry): CardSource | null {
  if (gaveUp(tried)) return null;
  const retry = retryTag(tried);
  if (tried.attempt === TRIES - 1) return { src: formatImageSrc(id, FALLBACK_WIDTH, retry) };
  return { src: formatImageSrc(id, FORMAT_IMAGE_WIDTH, retry), srcSet: srcSetOf(id, retry) };
}

// An image that failed before React was listening (a server-drawn page) shows up complete but empty.
export function loadedBroken(image: Pick<HTMLImageElement, "complete" | "naturalWidth">): boolean {
  return image.complete && image.naturalWidth === 0;
}
