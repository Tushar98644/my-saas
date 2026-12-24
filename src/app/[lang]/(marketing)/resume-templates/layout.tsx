import type { ReactNode } from "react";
import { requirePublished } from "@/i18n/publish";
import { SEO_PATHS } from "@/content/paths";

export default async function ResumeTemplatesLayout({ children }: { children: ReactNode }) {
  await requirePublished(SEO_PATHS.resumeTemplates);
  return children;
}
