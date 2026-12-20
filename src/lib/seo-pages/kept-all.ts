import { localizer } from "@/i18n/pages";

// For tests of what a page looks like, whichever company or amount it is about: kept.ts with every page kept.
//   vi.mock("@/lib/seo-pages/kept", () => import("@/lib/seo-pages/kept-all"));
export const JOBS_FOR_A_PAGE = 1;
export const JOBS_TO_KEEP_IT = 1;
export const worthAPage = ({ jobs }: { jobs: number }): boolean => jobs > 0;
export const keptIn = (): boolean => true;
export const keptCompanySlugs = (): string[] => [];
export const keptLinks = localizer;
