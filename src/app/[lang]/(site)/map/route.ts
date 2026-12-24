import { BOARD_PATHS } from "@/content/paths";
import { firstPlaces } from "@/features/board/lib/first-jobs";
import { languagesOf, lightPage } from "@/lean/app/route";

export const dynamic = "force-static";
export const revalidate = 86400;
export const generateStaticParams = () => languagesOf(BOARD_PATHS.map);
export const GET = lightPage("(site)/map", { firstPlaces });
