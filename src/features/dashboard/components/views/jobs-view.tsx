"use client";

import { JobsPage } from "@/features/jobs/components/jobs-page";
import { MyJobsHeader } from "../my-jobs-tabs";

// My jobs, Matches: the jobs that fit, one card at a time.
export default function JobsView() {
  return (
    <div className="flex flex-col gap-6">
      <MyJobsHeader current="matches" />
      <JobsPage />
    </div>
  );
}
