"use client";

import { useState } from "react";
import { ApplicationsPage } from "@/features/applications/components/applications-page";
import { stageFrom } from "../my-jobs-stage";
import { MyJobsHeader } from "../my-jobs-tabs";

const stageOf = (search: string) => stageFrom(new URLSearchParams(search).get("stage"));

// My jobs, Applications: the board. ?stage= (the old tabs' addresses) opens it on one stage.
export default function ApplicationsView({ search }: { search: string | null }) {
  const [stage, setStage] = useState(() => stageOf(search ?? ""));
  // Out of sight, the board stays as it was left.
  if (search !== null && stageOf(search) !== stage) setStage(stageOf(search));
  return (
    <div className="flex flex-col gap-6">
      <MyJobsHeader current="applications" />
      <ApplicationsPage key={stage ?? "all"} stage={stage} />
    </div>
  );
}
