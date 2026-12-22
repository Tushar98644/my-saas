import { memo } from "react";
import { themeFor } from "@/features/resume/components/pdf/themes";
import { ResumeBody } from "@/features/resume/components/web/resume-web";
import { webStyle } from "@/features/resume/components/web/web-style";
import { buildPdfModel, type PdfModel } from "@/features/resume/lib/pdf/model";
import { templateOf } from "@/features/resume/lib/pdf/templates";
import type { Resume, TemplateId } from "@/features/resume/lib/schema";
import { cn } from "@/lib/utils";

export type ResumePageProps = {
  resume: Resume;
  template?: TemplateId;
  className?: string;
};

export function ownPage(resume: Resume): { model: PdfModel; blank: boolean } {
  const model = buildPdfModel(resume);
  const blank =
    !model.name && !model.headline && model.sections.length === 0 && !model.extras?.length;
  return { model, blank };
}

export const ResumeThumbnail = memo(function ResumeThumbnail({
  resume,
  template,
  className,
}: ResumePageProps) {
  const theme = themeFor(resume, template);
  const { model, blank } = ownPage(resume);

  return (
    <div
      aria-hidden
      data-format={template ?? templateOf(resume)}
      className={cn(
        "@container relative aspect-17/22 w-full overflow-hidden bg-surface text-left select-none [content-visibility:auto]",
        className,
      )}
    >
      {blank ? (
        <BlankPage />
      ) : (
        <div
          className="absolute top-0 left-0 page-miniature overflow-hidden"
          style={{ ...webStyle(theme.styles.page, [], true), overflowWrap: "break-word" }}
        >
          <ResumeBody model={model} theme={theme} mini />
        </div>
      )}
    </div>
  );
});

function BlankPage() {
  return (
    <div className="absolute top-0 left-0 flex page-miniature flex-col gap-3 px-12 py-11">
      <div className="h-6 w-56 rounded-sm bg-surface-strong" />
      <div className="h-3 w-80 rounded-sm bg-surface-muted" />
      {[0, 1, 2].map((block) => (
        <div key={block} className="mt-8 flex flex-col gap-3">
          <div className="h-3.5 w-28 rounded-sm bg-surface-strong" />
          <div className="h-2.5 w-full rounded-sm bg-surface-muted" />
          <div className="h-2.5 w-11/12 rounded-sm bg-surface-muted" />
          <div className="h-2.5 w-4/5 rounded-sm bg-surface-muted" />
        </div>
      ))}
    </div>
  );
}
