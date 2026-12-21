import type { ReactNode } from "react";
import { SiteBrand } from "./brand";
import { SiteFooterView } from "./site-footer-view";
import type { SiteFooterData } from "./site-links";

const FOOT =
  "relative overflow-hidden pt-14 before:absolute before:top-0 before:right-[max(var(--px),calc((100%_-_1160px)/2))] before:left-[max(var(--px),calc((100%_-_1160px)/2))] before:h-px before:bg-(--line) max-sm:pt-11";

export function SiteFooterBar({ footer, picker }: { footer: SiteFooterData; picker?: ReactNode }) {
  return (
    <SiteFooterView
      brand={<SiteBrand href={footer.home} />}
      tagline={footer.tagline}
      label={footer.label}
      columns={footer.columns}
      year={footer.year}
      payments={footer.payments}
      picker={picker}
      classes={{ foot: FOOT, wrap: "mx-auto w-(--fw) px-(--px)" }}
    />
  );
}
