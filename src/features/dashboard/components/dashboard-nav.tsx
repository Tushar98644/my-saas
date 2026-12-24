"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { APP_PATHS, SiteNav, type NavPage } from "@/features/board/components/ui/site-nav";
import { LazyFeedbackDialog } from "@/features/feedback/components/lazy-feedback-dialog";
import { ROUTES } from "@/components/site/routes";
import { useMe } from "@/features/account/components/use-me";
import { canOpen, openView, useAddress } from "./open-view";
import { preloadPageCode } from "./page-code";
import { prefetchPageData } from "./prefetch";

function activeSection(pathname: string): NavPage {
  const path = pathname.replace(/^\/[a-z]{2}(?:-[A-Z]{2})?(?=\/dashboard)/, "");
  const under = (href: string) => path === href || path.startsWith(`${href}/`);
  if (under(APP_PATHS.myJobs) || under(ROUTES.dashboardJobs)) return "myJobs";
  if (under(APP_PATHS.resumes)) return "resumes";
  return "none";
}

export function DashboardNav() {
  const { user } = useMe();
  const { path } = useAddress(usePathname());
  const [feedback, setFeedback] = useState(false);
  return (
    <div className="board b-nav-host contents min-h-0">
      <SiteNav
        active={activeSection(path)}
        onOpen={openView}
        held={canOpen}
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
