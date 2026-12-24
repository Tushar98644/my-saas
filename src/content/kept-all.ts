import { localizer } from "@/i18n/pages";

// For tests: vi.mock("@/content/kept", () => import("@/content/kept-all"));
export const JOBS_FOR_A_PAGE = 1;
export const worthAPage = ({ jobs }: { jobs: number }): boolean => jobs > 0;
export const keptIn = (): boolean => true;
export const keptCompanySlugs = (): string[] => [];
export const movedCompanySlugs = (): string[] => [];
export const gonePages = (): string[] => [];
export const keptLinks = localizer;
