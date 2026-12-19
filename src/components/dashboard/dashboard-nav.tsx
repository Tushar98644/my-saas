"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import s from "@/components/board/board.module.css";
import { APP_PATHS, SiteNav, type NavPage } from "@/components/board/site-nav";
import { LazyFeedbackDialog } from "@/components/feedback/lazy-feedback-dialog";
import { ROUTES } from "@/components/site/routes";
import type { SessionUser } from "@/lib/auth/types";
import { cn } from "@/lib/utils";
import { preloadPageCode } from "./page-code";
import { prefetchPageData } from "./prefetch";

// My jobs holds the matches deck and the tracker; Resumes its own page; the rest light no link.
export function activeSection(pathname: string): NavPage {
  const path = pathname.replace(/^\/[a-z]{2}(?:-[A-Z]{2})?(?=\/dashboard)/, "");
  const under = (href: string) => path === href || path.startsWith(`${href}/`);
  if (under(APP_PATHS.myJobs) || under(ROUTES.dashboardJobs)) return "myJobs";
  if (under(APP_PATHS.resumes)) return "resumes";
  return "none";
}

// The board's nav on every app page, so the board and the app read as one site.
export function DashboardNav({ user }: { user: SessionUser }) {
  const pathname = usePathname();
  const [feedback, setFeedback] = useState(false);
  return (
    // The board's tokens without a box of its own, so the nav still sticks to the window.
    <div className={cn(s.root, s.navHost)}>
      <SiteNav
        active={activeSection(pathname)}
        onFeedback={() => setFeedback(true)}
        onIntent={(href) => {
          prefetchPageData(href, user);
          preloadPageCode(href);
        }}
      />
      <LazyFeedbackDialog open={feedback} onOpenChange={setFeedback} />
    </div>
  );
}
