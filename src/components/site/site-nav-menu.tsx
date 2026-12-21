"use client";

import {
  useEffect,
  useLayoutEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { IntentLink } from "@/components/site/intent-link";
import { PageLink } from "@/components/site/page-link";
import { ROUTES } from "@/components/site/routes";
import { useSignedIn } from "@/components/site/use-account-link";
import { fmt } from "@/i18n/format";
import { useSavedResumeTitle } from "@/features/resume/lib/store/saved-title";
import { cn } from "@/lib/utils";
import type { SiteLink } from "./brand";

type SiteCtaCopy = { check: string; continueWith: string };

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

  // Before the next key or press can come.
  useLayoutEffect(() => {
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
    <header
      ref={rootRef}
      className={cn(
        "sticky top-0 z-60 bg-(--bg) shadow-[0_1px_0_transparent] transition-[box-shadow] duration-200",
        scrolled && "shadow-[0_1px_0_var(--line)]",
      )}
    >
      <div
        className={cn(
          classes.wrap,
          "grid h-19 grid-cols-[1fr_auto_1fr] items-center max-[1001px]:grid-cols-[1fr_auto] max-sm:h-15",
        )}
      >
        {brand}
        <nav
          aria-label={copy.navLabel}
          className="flex gap-1 text-[14.5px] text-(--ink-2) max-[1001px]:hidden [&_a]:rounded-full [&_a]:px-3.25 [&_a]:py-1.75 [&_a]:whitespace-nowrap [&_a]:transition-[color,background-color] [&_a]:duration-150 [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-(--accent) [&_a:hover]:bg-(--surface-3) [&_a:hover]:text-neutral-950 in-[.site-v2:has([data-tool-back])]:[&_a:last-child]:font-medium in-[.site-v2:has([data-tool-back])]:[&_a:last-child]:text-neutral-950"
        >
          {links.map((link) => (
            <PageLink key={link.href} href={link.href} prefetch={false}>
              {link.label}
            </PageLink>
          ))}
        </nav>
        <div className="flex items-center gap-4.5 justify-self-end max-[1001px]:gap-2">
          {signedIn ? (
            <PageLink href={copy.dashboard.href} className={classes.barCta}>
              {copy.dashboard.label}
            </PageLink>
          ) : (
            <>
              {[copy.pricing, copy.signIn].map((link) => (
                <PageLink
                  key={link.href}
                  href={link.href}
                  prefetch={false}
                  className="text-[14.5px] text-(--ink-2) hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent) max-[1001px]:hidden"
                >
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
            className="-mr-2.5 hidden size-11 items-center justify-items-center rounded-full text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent) max-[1001px]:grid [&_svg]:size-5"
          >
            {open ? icons.close : icons.menu}
            <span className="sr-only">{copy.menu}</span>
          </button>
        </div>
      </div>
      <div
        id={panelId}
        hidden={!open}
        onClick={closeOnLink}
        className="border-t border-b border-(--line) bg-(--bg) shadow-[var(--sh-2)] min-[1001px]:hidden! [&[hidden]]:hidden"
      >
        <nav aria-label={copy.navLabel} className={cn(classes.wrap, "flex flex-col pt-2 pb-6")}>
          {[...links, copy.pricing].map((link) => (
            <PageLink
              key={link.href}
              href={link.href}
              prefetch={false}
              className="flex h-14 items-center justify-between border-b border-(--line) text-[16px] font-medium tracking-[-0.01em] text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent) [&_svg]:text-(--ink-3)"
            >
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
              <div className="mt-6 flex items-center justify-between gap-4">
                <PageLink
                  href={copy.signIn.href}
                  prefetch={false}
                  className="text-[16px] font-medium text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)"
                >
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
