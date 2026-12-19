"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { hoverIntent } from "@/components/dashboard/hover-intent";
import { ROUTES } from "@/components/site/routes";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";
import s from "./board.module.css";
import { Icon, type IconName } from "./icons";
import { LetterSwitch } from "./letter-switch";
import { BOARD_PATHS, useBoardHref, type boardHref } from "./links";
import { BookmarkIcon } from "./job-row";
import e from "./jobs.module.css";
import { openProSheet, ProSheetHost } from "./pro-sheet";
import { CloseIcon, Sheet } from "./sheet";
import { useViewer } from "./use-viewer";

export { BOARD_PATHS, boardHref, useBoardHref } from "./links";

const LOOKS = ["band", "sky", "top", "ink", "mist", "plain"];

// Board pages plus the signed-in app's own sections; "none" marks no link (account, trash, dashboard home).
export type NavPage = keyof typeof BOARD_PATHS | "myJobs" | "resumes" | "none";

// The signed-in app's sections in the shared nav. My jobs covers the matches deck and the tracker.
export const APP_PATHS = {
  myJobs: ROUTES.dashboardApplications,
  resumes: ROUTES.dashboardResumes,
  account: ROUTES.dashboardAccount,
  trash: "/dashboard/trash",
} as const;

type NavLink = { page: NavPage; icon: IconName; text: string; href: string; app?: boolean };

// One list for the bar and the phone menu: My jobs and Resumes when signed in.
function navLinks(
  t: Messages["boardFrame"]["nav"],
  signedIn: boolean | null,
  fixture: boolean,
  linkTo: typeof boardHref,
): NavLink[] {
  const board = (
    page: "jobs" | "companies" | "salaries" | "map" | "tools",
    text: string,
  ): NavLink => ({
    page,
    icon: page,
    text,
    href: linkTo(BOARD_PATHS[page], fixture),
  });
  return [
    board("jobs", t.jobs),
    ...(signedIn
      ? ([
          { page: "myJobs", icon: "myJobs", text: t.myJobs, href: APP_PATHS.myJobs, app: true },
          { page: "resumes", icon: "resumes", text: t.resumes, href: APP_PATHS.resumes, app: true },
        ] satisfies NavLink[])
      : []),
    board("companies", t.companies),
    board("salaries", t.salaries),
    board("map", t.map),
    board("tools", t.tools),
  ];
}

export function SiteNav({
  active,
  fixture = false,
  onFeedback,
  onIntent,
}: {
  active: NavPage;
  fixture?: boolean;
  // Inside the app: opens the feedback dialog from the account menu.
  onFeedback?: () => void;
  // Inside the app: warms a section's code and data when the pointer rests on its link.
  onIntent?: (href: string) => void;
}) {
  const linkTo = useBoardHref();
  const t = useMessages("boardFrame").nav;
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const viewer = useViewer();
  // Preview only: ?look=band|sky|top|ink|mist|plain picks the background, remembered across pages.
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("look");
    if (asked && LOOKS.includes(asked)) window.localStorage.setItem("board-look-2", asked);
    const look = window.localStorage.getItem("board-look-2");
    document.documentElement.dataset.look = look && LOOKS.includes(look) ? look : "band";
  }, []);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const addResume = linkTo(BOARD_PATHS.signIn, fixture, { next: ROUTES.dashboard });
  const saved = linkTo(BOARD_PATHS.jobs, fixture, { saved: "1" });
  const links = navLinks(t, viewer.user ? true : viewer.loading ? null : false, fixture, linkTo);
  // The extension's page lives under Tools.
  const here = (page: NavPage) =>
    active === page || (page === "tools" && active === "extension") ? "page" : undefined;
  const pricing: NavLink = {
    page: "pricing",
    icon: "pricing",
    text: t.pricing,
    href: linkTo(BOARD_PATHS.pricing, fixture),
  };
  const render = ({ page, icon, text, href, app }: NavLink, onClick?: () => void) =>
    app ? (
      <Link
        key={page}
        href={href}
        aria-current={here(page)}
        onClick={onClick}
        {...(onIntent ? hoverIntent().handlers(() => onIntent(href)) : {})}
      >
        <Icon name={icon} size={17} />
        {text}
      </Link>
    ) : (
      <a key={page} href={href} aria-current={here(page)}>
        <Icon name={icon} size={17} />
        {text}
      </a>
    );
  return (
    <header className={cn(s.nav, scrolled && s.navUp)}>
      <LetterSwitch />
      <div className={cn(s.wrap, s.navIn, active === "jobs" && s.wrapBoard)}>
        <a className={s.brand} href={linkTo(BOARD_PATHS.jobs, fixture)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/otto-sensei-mark.svg" alt="" width={28} height={28} />
          <span>Otto Sensei</span>
        </a>
        <nav className={cn(s.links, viewer.user && e.manyLinks)} aria-label={t.main}>
          {links.map((item) => render(item))}
        </nav>
        <div className={s.navR}>
          {viewer.user ? (
            <>
              {viewer.pro ? (
                // On the Jobs page the list has its own Saved button.
                active === "jobs" ? null : (
                  <a className={s.navSaved} href={saved} aria-label={t.savedJobs}>
                    <BookmarkIcon />
                    <span>{t.saved}</span>
                  </a>
                )
              ) : (
                <button
                  type="button"
                  className={cn(s.btn, s.fern, s.small, s.navPro)}
                  onClick={() => openProSheet()}
                >
                  {t.getPro}
                </button>
              )}
              <AccountMenu
                email={viewer.user.email}
                pro={viewer.pro}
                onFeedback={onFeedback}
                onSignOut={viewer.signOut}
              />
            </>
          ) : viewer.loading ? (
            <span className={s.navWait} aria-hidden />
          ) : (
            <>
              <a href={pricing.href} aria-current={here("pricing")}>
                {t.pricing}
              </a>
              <a
                href={linkTo(BOARD_PATHS.signIn, fixture, {
                  next: linkTo(BOARD_PATHS.jobs, fixture),
                })}
                aria-current={active === "signIn" ? "page" : undefined}
              >
                {t.signIn}
              </a>
              <Link className={cn(s.btn, s.fern, s.small)} href={addResume}>
                {t.addResume}
              </Link>
            </>
          )}
          <button
            type="button"
            className={s.burger}
            aria-haspopup="dialog"
            aria-expanded={menu}
            onClick={() => setMenu(true)}
          >
            <Icon name="menu" size={20} />
            {t.menu}
          </button>
        </div>
      </div>
      <Sheet open={menu} onClose={() => setMenu(false)} label={t.menu}>
        <div className={s.sheetIn}>
          <div className={s.sheetH}>
            <h2>{t.menu}</h2>
            <button
              type="button"
              className={s.x}
              onClick={() => setMenu(false)}
              aria-label={t.closeMenu}
            >
              <CloseIcon />
            </button>
          </div>
          <nav className={e.tiles} aria-label={t.main}>
            {[...links, ...(viewer.pro ? [] : [pricing])].map((item) =>
              render(item, () => setMenu(false)),
            )}
          </nav>
          <div className={s.menuAcct}>
            {viewer.user ? (
              <>
                <p className={s.menuWho}>
                  <span>{viewer.user.email}</span>
                  <small>{viewer.pro ? t.pro : t.free}</small>
                </p>
                <Link href={APP_PATHS.account} onClick={() => setMenu(false)}>
                  {t.accountBilling}
                </Link>
                <Link href={APP_PATHS.trash} onClick={() => setMenu(false)}>
                  {t.deleted}
                </Link>
                {onFeedback ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMenu(false);
                      onFeedback();
                    }}
                  >
                    {t.feedback}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    setMenu(false);
                    void viewer.signOut();
                  }}
                >
                  {t.signOut}
                </button>
                {viewer.pro ? null : (
                  <button
                    type="button"
                    className={cn(s.btn, s.fern, s.big, s.wide)}
                    onClick={() => {
                      setMenu(false);
                      openProSheet();
                    }}
                  >
                    {t.getPro}
                  </button>
                )}
              </>
            ) : (
              <>
                <a
                  href={linkTo(BOARD_PATHS.signIn, fixture, {
                    next: linkTo(BOARD_PATHS.jobs, fixture),
                  })}
                >
                  {t.signIn}
                </a>
                <Link className={cn(s.btn, s.fern, s.big, s.wide)} href={addResume}>
                  {t.addResume}
                </Link>
              </>
            )}
          </div>
        </div>
      </Sheet>
      <ProSheetHost />
    </header>
  );
}

// The signed-in person's round initial: their email and plan, Account and billing, Get Pro on Free,
// Recently deleted, Send feedback (inside the app) and Sign out.
function AccountMenu({
  email,
  pro,
  onFeedback,
  onSignOut,
}: {
  email: string;
  pro: boolean;
  onFeedback?: () => void;
  onSignOut: () => Promise<void>;
}) {
  const t = useMessages("boardFrame").nav;
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={box} className={s.acct}>
      <button
        type="button"
        className={s.avatar}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={fmt(t.account, { email })}
        onClick={() => setOpen(!open)}
      >
        {email[0]?.toUpperCase() ?? "?"}
      </button>
      {open ? (
        <div role="menu" className={s.acctMenu}>
          <div className={s.acctHead}>
            <span>{email}</span>
            <small>{pro ? t.pro : t.free}</small>
          </div>
          <Link role="menuitem" href={APP_PATHS.account} onClick={() => setOpen(false)}>
            {t.accountBilling}
          </Link>
          {pro ? null : (
            <button
              role="menuitem"
              type="button"
              onClick={() => {
                setOpen(false);
                openProSheet();
              }}
            >
              {t.getPro}
            </button>
          )}
          <Link role="menuitem" href={APP_PATHS.trash} onClick={() => setOpen(false)}>
            {t.deleted}
          </Link>
          {onFeedback ? (
            <button
              role="menuitem"
              type="button"
              onClick={() => {
                setOpen(false);
                onFeedback();
              }}
            >
              {t.feedback}
            </button>
          ) : null}
          <button
            role="menuitem"
            type="button"
            onClick={() => {
              setOpen(false);
              void onSignOut();
            }}
          >
            {t.signOut}
          </button>
        </div>
      ) : null}
    </div>
  );
}
