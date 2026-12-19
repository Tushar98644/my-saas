import { PageLink } from "@/components/site/page-link";
import { BRAND } from "@/config/brand";
import c from "./chrome.module.css";

export type SiteLink = { href: string; label: string };

// The otter mark as a 1.4 KB SVG, so no srcset, no image optimizer.
const OTTO_MARK_SRC = "/brand/otto-sensei-mark.svg";

export function SiteBrand({ href }: { href: string }) {
  return (
    <PageLink href={href} prefetch={false} className={c.brand}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed-size SVG needs no optimizer */}
      <img src={OTTO_MARK_SRC} width={36} height={36} alt="" />
      {BRAND.name}
    </PageLink>
  );
}
