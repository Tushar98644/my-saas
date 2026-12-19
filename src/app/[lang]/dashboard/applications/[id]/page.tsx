import { ApplicationHub } from "@/components/dashboard/applications/hub/application-hub";
import { pageTitle } from "../../page-title";

export const generateMetadata = () => pageTitle("application");

type Props = { params: Promise<{ id: string }> };

export default async function Page({ params }: Props) {
  const { id } = await params;
  return <ApplicationHub applicationId={id} />;
}
