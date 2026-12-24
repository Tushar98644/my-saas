import { BOARD_PATHS } from "@/content/paths";
import { firstSalaries } from "@/features/board/lib/first-jobs";
import { languagesOf, lightPage } from "@/lean/app/route";

export const dynamic = "force-static";
export const revalidate = 86400;
export const generateStaticParams = () => languagesOf(BOARD_PATHS.salaries);
export const GET = lightPage("(site)/salaries", { firstSalaries });
