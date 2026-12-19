import { fmt } from "@/i18n/format";
import type { Application } from "@/lib/applications/schema";
import type { ApplicationsMessages } from "../i18n";

export function sentLine(
  application: Pick<Application, "resumeId" | "resumeTitle">,
  titles: ReadonlyMap<string, { title: string }>,
  { row }: ApplicationsMessages,
): string {
  if (!application.resumeId) return row.notInOtto;
  const live = titles.get(application.resumeId);
  if (live) return fmt(row.quoted, { title: live.title });
  return application.resumeTitle
    ? fmt(row.quotedDeleted, { title: application.resumeTitle })
    : row.deletedResume;
}
