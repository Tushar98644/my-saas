"use client";

import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { IntentLink } from "@/components/site/intent-link";
import { PageLink } from "@/components/site/page-link";
import { ROUTES } from "@/components/site/routes";
import { useSignedIn } from "@/components/site/use-account-link";
import { fmt } from "@/i18n/format";
import { useSavedResumeTitle } from "@/lib/store/saved-title";
import { cn } from "@/lib/utils";
import type { SiteLink } from "./brand";
import c from "./chrome.module.css";

export type SiteCtaCopy = { check: string; continueWith: string };

export type SiteNavCopy = {
  navLabel: string;
  menu: string;
  pricing: SiteLink;
  signIn: SiteLink;
  dashboard: SiteLink;
  cta: SiteCtaCopy;
};

// Drawn by the server (site-nav.tsx), so the icon set stays out of this island.
export type SiteNavIcons = { menu: ReactNode; close: ReactNode; chev: ReactNode; arrow: ReactNode };

// The kit's classes, joined on the server so its class map stays out of this island.
export type SiteNavClasses = { wrap: string; barCta: string; menuCta: string };

// Past this many pixels the nav draws its bottom line.
const SCROLLED_AT = 8;

// The resume check without its file picker: it opens the studio, or the resume saved there.
function CheckResumeLink({
  copy,
  className,
  trailing,
}: {
  copy: SiteCtaCopy;
  className: string;
  trailing?: ReactNode;
}) {
  const savedTitle = useSavedResumeTitle();
  return (
    <IntentLink href={ROUTES.studio} className={className}>
      {savedTitle ? fmt(copy.continueWith, { title: savedTitle }) : copy.check}
      {trailing}
    </IntentLink>
  );
}

export function SiteNavMenu({
  brand,
  links,
  copy,
  icons,
  classes,
}: {
  brand: ReactNode;
  links: readonly SiteLink[];
  copy: SiteNavCopy;
  icons: SiteNavIcons;
  classes: SiteNavClasses;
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

  // A link to the page already open doesn't navigate, so any link in the panel closes it.
  const closeOnLink = (event: MouseEvent<HTMLElement>) => {
    if (event.target instanceof Element && event.target.closest("a")) setOpen(false);
  };

  return (
    <header ref={rootRef} className={cn(c.nav, scrolled && c.scrolled)}>
      <div className={cn(classes.wrap, c.navIn)}>
        {brand}
        <nav aria-label={copy.navLabel} className={c.navLinks}>
          {links.map((link) => (
            <PageLink key={link.href} href={link.href} prefetch={false}>
              {link.label}
            </PageLink>
          ))}
        </nav>
        <div className={c.navR}>
          {signedIn ? (
            <PageLink href={copy.dashboard.href} className={classes.barCta}>
              {copy.dashboard.label}
            </PageLink>
          ) : (
            <>
              {[copy.pricing, copy.signIn].map((link) => (
                <PageLink key={link.href} href={link.href} prefetch={false} className={c.login}>
                  {link.label}
                </PageLink>
              ))}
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
          {[...links, copy.pricing].map((link) => (
            <PageLink key={link.href} href={link.href} prefetch={false} className={c.ml}>
              {link.label}
              {icons.chev}
            </PageLink>
          ))}
          {signedIn ? (
            <PageLink href={copy.dashboard.href} className={classes.menuCta}>
              {copy.dashboard.label}
              {icons.arrow}
            </PageLink>
          ) : (
            <>
              <CheckResumeLink copy={copy.cta} className={classes.menuCta} trailing={icons.arrow} />
              <div className={c.mFoot}>
                <PageLink href={copy.signIn.href} prefetch={false} className={c.login}>
                  {copy.signIn.label}
                </PageLink>
              </div>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
