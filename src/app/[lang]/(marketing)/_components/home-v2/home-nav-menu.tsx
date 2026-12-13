"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { PageLink } from "@/components/site/page-link";
import { useSignedIn } from "@/components/site/use-account-link";
import { cn } from "@/lib/utils";
import { CheckResumeLink, type CheckResumeCopy } from "./check-resume-link";
import c from "./chrome.module.css";

export type HomeNavLink = { href: string; label: string };

export type HomeNavCopy = {
  navLabel: string;
  menu: string;
  signIn: HomeNavLink;
  dashboard: HomeNavLink;
  cta: CheckResumeCopy;
};

// Drawn by the server (home-nav.tsx), so the icon set stays out of this island.
export type HomeNavIcons = { menu: ReactNode; close: ReactNode; chev: ReactNode; arrow: ReactNode };

// The shared kit's classes, joined on the server so its class map stays out of this island.
export type HomeNavClasses = { wrap: string; barCta: string; menuCta: string };

// Past this many pixels the nav draws its bottom line.
const SCROLLED_AT = 8;

function NavAnchor({
  link,
  className,
  children,
}: {
  link: HomeNavLink;
  className?: string;
  children: ReactNode;
}) {
  // In-page targets stay plain anchors so the smooth scroller takes them.
  if (link.href.startsWith("#")) {
    return (
      <a href={link.href} className={className}>
        {children}
      </a>
    );
  }
  return (
    <PageLink href={link.href} prefetch={false} className={className}>
      {children}
    </PageLink>
  );
}

export function HomeNavMenu({
  brand,
  links,
  copy,
  icons,
  classes,
}: {
  brand: ReactNode;
  links: readonly HomeNavLink[];
  copy: HomeNavCopy;
  icons: HomeNavIcons;
  classes: HomeNavClasses;
}) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const signedIn = useSignedIn();
  const panelId = useId();
  const rootRef = useRef<HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SCROLLED_AT);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && rootRef.current?.contains(event.target)) return;
      setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Same-page links don't navigate, so any link in the panel closes it.
  const closeOnLink = (event: MouseEvent<HTMLElement>) => {
    if (event.target instanceof Element && event.target.closest("a")) setOpen(false);
  };

  return (
    <header ref={rootRef} className={cn(c.nav, scrolled && c.scrolled)}>
      <div className={cn(classes.wrap, c.navIn)}>
        {brand}
        <nav aria-label={copy.navLabel} className={c.navLinks}>
          {links.map((link) => (
            <NavAnchor key={link.href} link={link}>
              {link.label}
            </NavAnchor>
          ))}
        </nav>
        <div className={c.navR}>
          {signedIn ? (
            <Link href={copy.dashboard.href} className={classes.barCta}>
              {copy.dashboard.label}
            </Link>
          ) : (
            <>
              <Link href={copy.signIn.href} prefetch={false} className={c.login}>
                {copy.signIn.label}
              </Link>
              <CheckResumeLink copy={copy.cta} className={classes.barCta} />
            </>
          )}
          <button
            ref={buttonRef}
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((value) => !value)}
            className={c.menuBtn}
          >
            {open ? icons.close : icons.menu}
            <span className="sr-only">{copy.menu}</span>
          </button>
        </div>
      </div>
      <div id={panelId} hidden={!open} onClick={closeOnLink} className={c.mnav}>
        <nav aria-label={copy.navLabel} className={cn(classes.wrap, c.mnavIn)}>
          {links.map((link) => (
            <NavAnchor key={link.href} link={link} className={c.ml}>
              {link.label}
              {icons.chev}
            </NavAnchor>
          ))}
          {signedIn ? (
            <Link href={copy.dashboard.href} className={classes.menuCta}>
              {copy.dashboard.label}
              {icons.arrow}
            </Link>
          ) : (
            <>
              <CheckResumeLink copy={copy.cta} className={classes.menuCta} trailing={icons.arrow} />
              <div className={c.mFoot}>
                <Link href={copy.signIn.href} prefetch={false} className={c.login}>
                  {copy.signIn.label}
                </Link>
              </div>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
