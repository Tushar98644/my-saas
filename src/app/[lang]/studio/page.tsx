import { Suspense } from "react";
import { ExampleParam } from "@/features/studio/components/example-param";
import { StudioShell } from "@/features/studio/components/studio-shell";
import { JobLinkParam } from "@/features/tailor/components/job/job-link-param";
import { PostParam } from "@/features/tailor/components/job/post-param";

export default function StudioPage() {
  return (
    <>
      <StudioShell />
      {/* Reads the URL in the browser only, so the rest of the page still prerenders. */}
      <Suspense fallback={null}>
        <JobLinkParam />
        <PostParam />
        <ExampleParam />
      </Suspense>
    </>
  );
}
