"use client";

import type { ReactNode } from "react";
import { PageLink } from "@/components/site/page-link";
import { BRAND } from "@/config/brand";
import type { SiteLink } from "./brand";
import c from "./chrome.module.css";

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
        <div className={c.footGrid}>
          <div className={c.footBrand}>
            {brand}
            <p>{tagline}</p>
          </div>
          <nav aria-label={label} className={c.footNav}>
            {columns.map((column) => (
              <div key={column.id} className={c.fcol}>
                <h2 id={`site-footer-${column.id}`}>{column.title}</h2>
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
        <div className={c.footBot}>
          <span>
            © {year} {BRAND.name} · {payments}
          </span>
          {picker}
        </div>
      </div>
      <div aria-hidden="true" className={c.wordmark}>
        {BRAND.name}
      </div>
    </footer>
  );
}
