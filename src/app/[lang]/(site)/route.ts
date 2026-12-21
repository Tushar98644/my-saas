import { BOARD_PATHS } from "@/content/paths";
import { firstJobs } from "@/features/board/lib/first-jobs";
import { loadStartupFacets } from "@/features/jobs/lib/companies/public-pages-load";
import { languagesOf, lightPage } from "@/lean/app/route";

// Kept a day, and renewed by the daily job run.
export const dynamic = "force-static";
export const revalidate = 86400;
export const generateStaticParams = () => languagesOf(BOARD_PATHS.jobs);
export const GET = lightPage("(site)", { firstJobs, loadStartupFacets });
