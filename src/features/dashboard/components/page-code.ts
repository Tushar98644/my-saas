"use client";

import { workProfileDialog } from "@/features/eligibility/components/lazy-work-profile-dialog";
import { ROUTES } from "@/components/site/routes";
import { lazyModule } from "@/components/ui/lazy";

// Each page's split-out parts, in one place so the shell can fetch them before a visit.
export const resumeSections = lazyModule(() => import("./resume-sections"));
export const jobCards = lazyModule(() => import("@/features/jobs/components/job-card"));

type Loader = { load: () => Promise<unknown> };

const PAGE_CODE: Record<string, readonly Loader[]> = {
  [ROUTES.dashboard]: [resumeSections],
  [ROUTES.dashboardResumes]: [resumeSections],
  [ROUTES.dashboardJobs]: [jobCards, workProfileDialog],
};

function load(loaders: Iterable<Loader>): void {
  for (const loader of loaders) void loader.load().catch(() => {});
}

export function preloadPageCode(href: string): void {
  load(PAGE_CODE[href] ?? []);
}

export function preloadAllPageCode(): void {
  load(new Set(Object.values(PAGE_CODE).flat()));
}
