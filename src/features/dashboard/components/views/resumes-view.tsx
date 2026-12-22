"use client";

import type { ExampleLinks } from "../library/start-more";
import { ResumesPage } from "../resumes-page";

export default function ResumesView({ examples }: { examples: ExampleLinks }) {
  return <ResumesPage examples={examples} />;
}
