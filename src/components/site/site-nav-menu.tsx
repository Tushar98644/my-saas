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
import { useMe } from "@/features/account/components/use-me";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import { ACCOUNT_CIRCLE } from "./account-circle";
import type { MemberNav } from "./board-links";
import type { SiteLink } from "./brand";

export type SiteNavCopy = {
  navLabel: string;
  menu: string;
  pricing: SiteLink;
  signIn: SiteLink;
  member: MemberNav;
  cta: { check: string };
};

export type SiteNavIcons = Record<"menu" | "close" | "chev" | "arrow" | "saved", ReactNode>;

export type SiteNavClasses = { wrap: string; barCta: string; menuCta: string };

const SCROLLED_AT = 8;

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
  const { user } = useMe();
  const { member } = copy;
  const free = user?.plan === "free";
  const pages = user ? [...links.slice(0, 1), ...member.links, ...links.slice(1)] : links;
  const panelId = useId();
  const rootRef = useRef<HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SCROLLED_AT);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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

  const closeOnLink = (event: MouseEvent<HTMLElement>) => {
    if (event.target instanceof Element && event.target.closest("a")) setOpen(false);
  };

  const barCta = cn(
    classes.barCta,
    "max-sm:inline-flex max-sm:after:absolute max-sm:after:-inset-y-1 max-sm:after:inset-x-0 max-sm:[.site-v2:not(.app-v3)_&]:min-h-0",
  );

  return (
    <header
      ref={rootRef}
      className={cn(
        "sticky top-0 z-60 bg-(--bg) shadow-[0_1px_0_transparent] transition-[box-shadow] duration-200 [view-transition-name:site-bar]",
        scrolled && "shadow-[0_1px_0_var(--line)]",
      )}
    >
      <div
        className={cn(
          classes.wrap,
          "grid h-19 grid-cols-[1fr_auto_1fr] items-center max-wide:grid-cols-[1fr_auto] max-sm:h-15 max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-1 [&>a]:text-[24px] [&>a]:tracking-[-0.022em] [&>a]:whitespace-nowrap max-sm:[&>a]:h-11 max-sm:[&>a]:flex-wrap max-sm:[&>a]:gap-2 max-sm:[&>a]:overflow-hidden max-sm:[&>a]:py-1.75 max-sm:[&>a]:text-[21px]",
        )}
      >
        {brand}
        <nav
          aria-label={copy.navLabel}
          className="flex gap-1 text-[14.5px] text-(--ink-2) max-wide:hidden [&_a]:rounded-full [&_a]:px-3.25 [&_a]:py-1.75 [&_a]:whitespace-nowrap [&_a]:transition-[color,background-color] [&_a]:duration-150 [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-(--accent) [&_a:hover]:bg-[#eaecf5] [&_a:hover]:text-neutral-950 in-[.site-v2:has([data-tool-back])]:[&_a:last-child]:font-medium in-[.site-v2:has([data-tool-back])]:[&_a:last-child]:text-neutral-950"
        >
          {pages.map((link) => (
            <PageLink key={link.href} href={link.href} prefetch={false}>
              {link.label}
            </PageLink>
          ))}
        </nav>
        <div className="flex items-center gap-4.5 justify-self-end max-wide:gap-2">
          {user ? (
            <>
              {free ? (
                <PageLink href={member.getPro.href} prefetch={false} className={classes.barCta}>
                  {member.getPro.label}
                </PageLink>
              ) : (
                <PageLink
                  href={member.saved.href}
                  prefetch={false}
                  className="inline-flex min-h-9 items-center gap-1.5 text-[14.5px] whitespace-nowrap text-(--ink-2) hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent) max-sm:hidden [&_svg]:size-4"
                >
                  {icons.saved}
                  {member.saved.label}
                </PageLink>
              )}
              <PageLink
                href={member.account.href}
                prefetch={false}
                aria-label={fmt(member.account.label, { email: user.email })}
                className={ACCOUNT_CIRCLE}
              >
                {user.email[0]?.toUpperCase()}
              </PageLink>
            </>
          ) : (
            <>
              {[copy.pricing, copy.signIn].map((link) => (
                <PageLink
                  key={link.href}
                  href={link.href}
                  prefetch={false}
                  className="text-[14.5px] whitespace-nowrap text-(--ink-2) first:font-medium first:text-neutral-950 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent) max-wide:hidden"
                >
                  {link.label}
                </PageLink>
              ))}
              <IntentLink href={ROUTES.studio} className={barCta}>
                {copy.cta.check}
              </IntentLink>
            </>
          )}
          <button
            ref={buttonRef}
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((value) => !value)}
            className="hidden h-11 cursor-pointer items-center gap-1.75 rounded-[10px] pr-1 pl-2 text-[14px] leading-none font-medium text-neutral-950 hover:bg-[#eaecf5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent) max-wide:inline-flex [&_svg]:size-5"
          >
            {open ? icons.close : icons.menu}
            {copy.menu}
          </button>
        </div>
      </div>
      <div
        id={panelId}
        hidden={!open}
        onClick={closeOnLink}
        className="border-t border-b border-(--line) bg-(--bg) shadow-[var(--sh-2)] wide:hidden! [&[hidden]]:hidden"
      >
        <nav aria-label={copy.navLabel} className={cn(classes.wrap, "flex flex-col pt-2 pb-6")}>
          {[...pages, ...(user ? [] : [copy.pricing])].map((link) => (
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
          {user ? (
            free ? (
              <PageLink href={member.getPro.href} prefetch={false} className={classes.menuCta}>
                {member.getPro.label}
                {icons.arrow}
              </PageLink>
            ) : null
          ) : (
            <>
              <IntentLink href={ROUTES.studio} className={classes.menuCta}>
                {copy.cta.check}
                {icons.arrow}
              </IntentLink>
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
