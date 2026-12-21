"use client";

import type { ReactNode } from "react";
import { PageLink } from "@/components/site/page-link";
import { BRAND } from "@/config/brand";
import type { SiteLink } from "./brand";

export type SiteFooterColumn = { id: string; title: string; links: SiteLink[] };

// The kit's classes, joined on the server so its class map stays out of this island.
export type SiteFooterClasses = { foot: string; wrap: string };

export type SiteFooterViewProps = {
  // Drawn by the server (site-footer.tsx), so the image helper stays out of this island.
  brand: ReactNode;
  tagline: string;
  label: string;
  columns: SiteFooterColumn[];
  year: number;
  payments: string;
  // The language links; none on the 404, whose address isn't a page in any language.
  picker?: ReactNode;
  classes: SiteFooterClasses;
};

// The footer's markup as a client part: each page's RSC payload (and the 404's, which Next puts in every page's) carries
// its words and links as data, not as a tree of elements, so less is stored with every cached page. Same HTML as before.
export function SiteFooterView({
  brand,
  tagline,
  label,
  columns,
  year,
  payments,
  picker,
  classes,
}: SiteFooterViewProps) {
  return (
    <footer id="footer" className={classes.foot}>
      <div className={classes.wrap}>
        <div className="grid grid-cols-[1.6fr_minmax(0,5fr)] gap-8 max-[1181px]:grid-cols-1 max-sm:gap-x-6 max-sm:gap-y-7">
          <div>
            {brand}
            <p className="mt-4 max-w-60 text-[14px] leading-[1.5] text-(--ink-2)">{tagline}</p>
          </div>
          <nav
            aria-label={label}
            className="grid [grid-auto-columns:minmax(0,1fr)] grid-flow-col gap-8 max-[1181px]:grid-flow-row max-[1181px]:grid-cols-3 max-sm:grid-cols-2 max-sm:gap-x-6 max-sm:gap-y-7"
          >
            {columns.map((column) => (
              <div
                key={column.id}
                className="[&_a]:block [&_a]:px-0 [&_a]:py-1 [&_a]:text-[14px] [&_a]:leading-[1.5] [&_a]:text-(--ink-2) max-sm:[&_a]:px-0 max-sm:[&_a]:py-2.75 [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-(--accent) [&_a:hover]:text-neutral-950"
              >
                <h2
                  className="mb-2.5 font-board text-[14px] leading-[1.4] font-semibold tracking-[-0.005em] text-neutral-950"
                  id={`site-footer-${column.id}`}
                >
                  {column.title}
                </h2>
                <ul aria-labelledby={`site-footer-${column.id}`}>
                  {column.links.map((link) => (
                    <li key={link.href}>
                      {link.href.startsWith("/") ? (
                        <PageLink href={link.href} prefetch={false}>
                          {link.label}
                        </PageLink>
                      ) : (
                        <a href={link.href}>{link.label}</a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-t border-(--line) pt-5 pb-7 text-[13px] text-(--ink-2)">
          <span>
            © {year} {BRAND.name} · {payments}
          </span>
          {picker}
        </div>
      </div>
    </footer>
  );
}
