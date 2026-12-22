"use client";

import { CopyButton, useCopy } from "@/features/tools/components/shared/answer-letter";
import { WorkError, WorkHalf } from "@/features/tools/components/shared/workbench";

// The description a career centre copies to its own page.
export function CentreBlurb({
  title,
  text,
  hint,
  words,
}: {
  title: string;
  text: string;
  hint: string;
  words: { copy: string; copied: string; cantCopy: string };
}) {
  const copying = useCopy(text);
  return (
    <WorkHalf
      id="centres-blurb-title"
      title={title}
      actions={<CopyButton copying={copying} words={words} />}
    >
      <p className="text-[15px]/[1.65] text-pretty wrap-break-word text-ink select-all">{text}</p>
      {/* The error takes the hint's place, so nothing moves. */}
      {copying.failed ? (
        <WorkError>{words.cantCopy}</WorkError>
      ) : (
        <p className="text-[13.5px]/5 text-pretty text-muted">{hint}</p>
      )}
    </WorkHalf>
  );
}
