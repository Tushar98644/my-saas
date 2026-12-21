import { TrashPage } from "@/features/dashboard/components/trash/trash-page";
import { pageTitle } from "../page-title";

export const generateMetadata = () => pageTitle("trash");

export default function Page() {
  return <TrashPage />;
}
