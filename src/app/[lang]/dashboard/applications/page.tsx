import { ApplicationsPage } from "@/components/dashboard/applications/applications-page";
import { stageFrom } from "@/components/dashboard/my-jobs-stage";
import { MyJobsHeader } from "@/components/dashboard/my-jobs-tabs";
import { pageTitle } from "../page-title";

export const generateMetadata = () => pageTitle("applications");

// My jobs, Applications: the board. ?stage= (the old tabs' addresses) opens it on one stage.
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ stage?: string | string[] }>;
}) {
  const stage = stageFrom((await searchParams).stage);
  return (
    <div className="flex flex-col gap-6">
      <MyJobsHeader current="applications" />
      <ApplicationsPage key={stage ?? "all"} stage={stage} />
    </div>
  );
}
