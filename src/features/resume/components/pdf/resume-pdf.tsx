import type { PdfPageSize } from "@/features/resume/lib/pdf/page-size";
import type { Resume, TemplateId } from "@/features/resume/lib/schema";
import { ResumeDocument } from "./document";
import { themeFor } from "./themes";

export type ResumePdfProps = {
  resume: Resume;
  pageSize?: PdfPageSize;
  template?: TemplateId;
};

export function ResumePdf({ resume, pageSize = "LETTER", template }: ResumePdfProps) {
  return <ResumeDocument resume={resume} pageSize={pageSize} theme={themeFor(resume, template)} />;
}
