import { BOARD_PATHS } from "@/content/paths";
import { boardCounts } from "@/features/board/lib/first-jobs";
import { languagesOf, lightPage } from "@/lean/app/route";

// Kept a day, and renewed by the daily job run: it says how many jobs are open.
export const dynamic = "force-static";
export const revalidate = 86400;
export const generateStaticParams = () => languagesOf(BOARD_PATHS.pricing);
export const GET = lightPage("(site)/pricing", { boardCounts });
