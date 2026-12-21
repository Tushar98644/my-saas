import { JobsPage } from "@/features/jobs/components/jobs-page";
import { MyJobsHeader } from "@/features/dashboard/components/my-jobs-tabs";
import { pageTitle } from "../page-title";

export const generateMetadata = () => pageTitle("jobs");

// My jobs, Matches: the jobs that fit, one card at a time.
export default function Page() {
  return (
    <div className="flex flex-col gap-6">
      <MyJobsHeader current="matches" />
      <JobsPage />
    </div>
  );
}
