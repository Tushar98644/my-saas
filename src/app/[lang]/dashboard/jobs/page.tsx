import { JobsPage } from "@/components/dashboard/jobs/jobs-page";
import { MyJobsHeader } from "@/components/dashboard/my-jobs-tabs";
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
