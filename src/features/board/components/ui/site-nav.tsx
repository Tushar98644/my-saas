"use client";

import { LOGO } from "@/lib/assets/logo";
import { useEffect, useRef, useState } from "react";
import { hoverIntent } from "@/features/dashboard/components/hover-intent";
import { IntentLink } from "@/components/site/intent-link";
import { ROUTES } from "@/components/site/routes";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";
import { Icon, type IconName, BookmarkIcon } from "./icons";
import { APP_PATHS, BOARD_PATHS, useBoardHref, useSignInLink, type boardHref } from "./links";
import { useMenuOffer } from "../pro/pro-offer";
import { openProSheet, ProSheetHost } from "../pro/pro-sheet";
import { CloseIcon, Sheet } from "./sheet";
import { useViewer } from "../search/use-viewer";
import { btn, ICON_BUTTON } from "./ui";

// One line of the phone's menu, and of the account menu.
const ROW = "cursor-pointer py-2.5 text-left text-[15px] text-neutral-950";
const ITEM =
  "block w-full cursor-pointer rounded-[9px] px-2.5 py-2.25 text-left text-[14px] text-neutral-950 hover:bg-pen-50";

export { APP_PATHS, BOARD_PATHS, boardHref, useBoardHref } from "./links";

// Board pages plus the signed-in app's own sections; "none" marks no link (account, trash, dashboard home).
export type NavPage = keyof typeof BOARD_PATHS | "myJobs" | "resumes" | "none";

type NavLink = { page: NavPage; icon: IconName; text: string; href: string; app?: boolean };

// One list for the bar and the phone menu: My jobs and Resumes when signed in.
function navLinks(
  t: Messages["boardFrame"]["nav"],
  signedIn: boolean | null,
  linkTo: typeof boardHref,
): NavLink[] {
  const board = (
    page: "jobs" | "companies" | "salaries" | "map" | "tools",
    text: string,
  ): NavLink => ({
    page,
    icon: page,
    text,
    href: linkTo(BOARD_PATHS[page]),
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
  onFeedback,
  onIntent,
  onOpen,
  held,
}: {
  active: NavPage;
  // Inside the app: opens the feedback dialog from the account menu.
  onFeedback?: () => void;
  // Inside the app: warms a section's code and data when the pointer rests on its link.
  onIntent?: (href: string) => void;
  // Inside the app: shows a page the browser already has. False leaves the click to the link.
  onOpen?: (href: string) => boolean;
  held?: (href: string) => boolean;
}) {
  const linkTo = useBoardHref();
  const t = useMessages("boardFrame").nav;
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const viewer = useViewer();
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const signIn = useSignInLink();
  const addResume = linkTo(BOARD_PATHS.signIn, { next: ROUTES.dashboard });
  const saved = linkTo(BOARD_PATHS.jobs, { saved: "1" });
  const links = navLinks(t, viewer.user ? true : viewer.loading ? null : false, linkTo);
  // The extension's page lives under Tools.
  const here = (page: NavPage) =>
    active === page || (page === "tools" && active === "extension") ? "page" : undefined;
  const pricing: NavLink = {
    page: "pricing",
    icon: "pricing",
    text: useMenuOffer(),
    href: linkTo(BOARD_PATHS.pricing),
  };
  const render = ({ page, icon, text, href, app }: NavLink, onClick?: () => void) =>
    app ? (
      <IntentLink
        key={page}
        href={href}
        aria-current={here(page)}
        onClick={onClick}
        held={held}
        onNavigate={(event) => {
          if (onOpen?.(href)) event.preventDefault();
        }}
        {...(onIntent ? hoverIntent().handlers(() => onIntent(href)) : {})}
      >
        <Icon name={icon} size={17} />
        {text}
      </IntentLink>
    ) : (
      <a key={page} href={href} aria-current={here(page)}>
        <Icon name={icon} size={17} />
        {text}
      </a>
    );
  return (
    <header
      className={cn(
        "sticky top-0 z-40 bg-page shadow-[0_1px_0_transparent] transition-[box-shadow] duration-200 [view-transition-name:site-bar]",
        scrolled && "shadow-[0_1px_0_var(--color-neutral-200)]",
      )}
    >
      <div
        className={cn(
          "mx-auto grid h-(--navH) max-w-340 grid-cols-[1fr_auto_1fr] items-center px-10 max-wide:grid-cols-[auto_1fr] max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-1 max-sm:px-4",
          active === "jobs" && "max-sm:px-3 max-sm:[--edge:12px]",
        )}
      >
        <a
          className="flex items-center gap-2.75 justify-self-start font-title text-[24px] leading-none tracking-[-0.022em] whitespace-nowrap max-sm:h-7.5 max-sm:flex-wrap max-sm:gap-2 max-sm:overflow-hidden max-sm:text-[21px]"
          href={linkTo(BOARD_PATHS.jobs)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="relative -top-px size-9 max-sm:size-7.5"
            src={LOGO}
            alt=""
            width={28}
            height={28}
          />
          <span>Otto Sensei</span>
        </a>
        <nav
          className={cn(
            "flex gap-1 text-[14.5px] text-neutral-600 max-wide:hidden [&_a]:rounded-full [&_a]:px-3.25 [&_a]:py-1.75 [&_a]:transition-[color,background-color] [&_a]:duration-150 in-[.b-nav-host]:[&_a]:whitespace-nowrap [&_a_svg]:hidden [&_a:hover]:bg-[#eaecf5] [&_a:hover]:text-neutral-950 [&_a[aria-current]]:font-medium [&_a[aria-current]]:text-neutral-950",
            viewer.user && "max-[1341px]:[&_svg]:hidden",
          )}
          aria-label={t.main}
        >
          {links.map((item) => render(item))}
        </nav>
        <div className="flex items-center gap-4.5 justify-self-end text-[14.5px] text-neutral-600 max-sm:gap-2">
          {viewer.user ? (
            <>
              {viewer.pro ? (
                // On the Jobs page the list has its own Saved button.
                active === "jobs" ? null : (
                  <a
                    className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap hover:text-neutral-950 max-wide:h-11 max-wide:w-10 max-wide:justify-center max-wide:text-neutral-950 max-sm:hidden max-wide:[&_svg]:size-4.5"
                    href={saved}
                    aria-label={t.savedJobs}
                  >
                    <BookmarkIcon />
                    <span className="max-wide:sr-only">{t.saved}</span>
                  </a>
                )
              ) : (
                <button
                  type="button"
                  className={btn("ink", "md", "max-sm:hidden")}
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
            <span className="h-9 w-40 min-w-0 flex-[0_1_160px]" aria-hidden />
          ) : (
            <>
              <a
                className="font-medium whitespace-nowrap text-neutral-950 hover:underline hover:underline-offset-4 max-sm:hidden"
                href={pricing.href}
                aria-current={here("pricing")}
              >
                {pricing.text}
              </a>
              <a
                className="hover:text-neutral-950 max-sm:hidden"
                {...signIn}
                aria-current={active === "signIn" ? "page" : undefined}
              >
                {t.signIn}
              </a>
              <IntentLink className={btn("ink")} href={addResume}>
                {t.addResume}
              </IntentLink>
            </>
          )}
          <button
            type="button"
            className="inline-flex h-11 cursor-pointer items-center gap-1.75 rounded-[10px] pr-1 pl-2 text-[14px] leading-none font-medium text-neutral-950 hover:bg-[#eaecf5] wide:hidden"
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
        <div className="flex h-full flex-col">
          <div className="flex min-h-15 flex-none items-center gap-3 border-b border-rule pr-3 pl-5">
            <h2 className="mr-auto text-[17px] font-semibold tracking-[-0.01em]">{t.menu}</h2>
            <button
              type="button"
              className={ICON_BUTTON}
              onClick={() => setMenu(false)}
              aria-label={t.closeMenu}
            >
              <CloseIcon />
            </button>
          </div>
          <nav
            className="grid grid-cols-3 gap-2 px-4 py-3.5 text-center [&_a]:flex [&_a]:min-h-21 [&_a]:flex-col [&_a]:items-center [&_a]:justify-center [&_a]:gap-1.75 [&_a]:rounded-[14px] [&_a]:bg-[#f3f6fb] [&_a]:text-[14px] [&_a]:font-medium [&_a]:text-neutral-950 [&_a_svg]:size-5.5 [&_a[aria-current]]:bg-pen-50 [&_a[aria-current]]:text-pen-700 [&_a[aria-current]]:shadow-[inset_0_0_0_2px_var(--color-pen-600)]"
            aria-label={t.main}
          >
            {[...links, ...(viewer.pro ? [] : [pricing])].map((item) =>
              render(item, () => setMenu(false)),
            )}
          </nav>
          <div className="mt-auto flex flex-col border-t border-rule px-5.5 pt-4 pb-[calc(20px_+_env(safe-area-inset-bottom))]">
            {viewer.user ? (
              <>
                <p className="mb-1.5 flex flex-col">
                  <span className="truncate text-[14px] font-medium">{viewer.user.email}</span>
                  <small className="text-[12.5px] text-soft">{viewer.pro ? t.pro : t.free}</small>
                </p>
                <IntentLink className={ROW} href={APP_PATHS.account} onClick={() => setMenu(false)}>
                  {t.accountBilling}
                </IntentLink>
                <IntentLink className={ROW} href={APP_PATHS.trash} onClick={() => setMenu(false)}>
                  {t.deleted}
                </IntentLink>
                {onFeedback ? (
                  <button
                    className={ROW}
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
                  className={ROW}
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
                    className={btn("ink", "lg", "mt-3 w-full")}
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
                <a className={ROW} {...signIn}>
                  {t.signIn}
                </a>
                <IntentLink className={btn("ink", "lg", "mt-3 w-full")} href={addResume}>
                  {t.addResume}
                </IntentLink>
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
    <div ref={box} className="relative">
      <button
        type="button"
        className="grid size-9 cursor-pointer place-items-center rounded-full bg-pen-700 text-[14px] font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pen-500 pointer-coarse:size-10"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={fmt(t.account, { email })}
        onClick={() => setOpen(!open)}
      >
        {email[0]?.toUpperCase() ?? "?"}
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute top-[calc(100%_+_8px)] right-0 z-30 flex w-60 animate-[board-menu-in_0.15s_ease-out] flex-col rounded-[14px] bg-white p-1.5 shadow-[0_0_0_1px_var(--color-neutral-200),0_16px_40px_-12px_rgb(30_50_110/0.25)]"
        >
          <div className="mb-1 flex flex-col gap-0.5 border-b border-rule px-2.5 pt-2.5 pb-3">
            <span className="truncate text-[14px] font-medium text-neutral-950">{email}</span>
            <small className="text-[12.5px] text-soft">{pro ? t.pro : t.free}</small>
          </div>
          <IntentLink
            className={ITEM}
            role="menuitem"
            href={APP_PATHS.account}
            onClick={() => setOpen(false)}
          >
            {t.accountBilling}
          </IntentLink>
          {pro ? null : (
            <button
              className={ITEM}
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
          <IntentLink
            className={ITEM}
            role="menuitem"
            href={APP_PATHS.trash}
            onClick={() => setOpen(false)}
          >
            {t.deleted}
          </IntentLink>
          {onFeedback ? (
            <button
              className={ITEM}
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
            className={ITEM}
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
