import { getImageProps } from "next/image";
import Link from "next/link";
import { BRAND } from "@/config/brand";
import { pageKey, type Localize, type PageKey } from "@/i18n/pages";
import c from "./chrome.module.css";

export const OTTO_ICON_SRC = "/brand/otto-sensei-icon-512.png";

export type SiteLink = { href: string; label: string };

// The otter app icon at a fixed size, as a plain <img> (no image runtime on the page).
export function OttoIcon({
  size,
  alt = "",
  eager = false,
}: {
  size: number;
  alt?: string;
  eager?: boolean;
}) {
  const { props } = getImageProps({
    src: OTTO_ICON_SRC,
    alt,
    width: size,
    height: size,
    loading: eager ? "eager" : "lazy",
  });
  // eslint-disable-next-line @next/next/no-img-element -- next/image's own props, without its client runtime
  return <img {...props} alt={alt} />;
}

// The otter mark as a 1.4 KB SVG on the icon's own tile (chrome.module.css), so no srcset, no image optimizer.
export const OTTO_MARK_SRC = "/brand/otto-sensei-mark.svg";

export function SiteBrand({ href }: { href: string }) {
  return (
    <Link href={href} prefetch={false} className={c.brand}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed-size SVG needs no optimizer */}
      <img src={OTTO_MARK_SRC} width={28} height={28} alt="" />
      {BRAND.name}
    </Link>
  );
}

// A link only to a page published in this language; mail links always stay.
export function publishedLink(
  href: Localize,
  published: ReadonlySet<PageKey>,
  link: SiteLink,
): SiteLink[] {
  if (!link.href.startsWith("/")) return [link];
  const key = pageKey(link.href);
  return key !== null && published.has(key) ? [{ ...link, href: href(link.href) }] : [];
}
