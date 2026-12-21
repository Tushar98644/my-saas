import { BOARD_PATHS } from "@/content/paths";
import { firstCompanies } from "@/features/board/lib/first-jobs";
import { languagesOf, lightPage } from "@/lean/app/route";

// Kept a day, and renewed by the daily job run.
export const dynamic = "force-static";
export const revalidate = 86400;
export const generateStaticParams = () => languagesOf(BOARD_PATHS.companies);
export const GET = lightPage("(site)/companies", { firstCompanies });
