"use client";

import { CopyButton, useCopy } from "@/features/tools/components/shared/answer-letter";
import { Paper, PaperPanel } from "@/features/tools/components/shared/letter-paper";
import { WorkError } from "@/features/tools/components/shared/workbench";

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
    <PaperPanel
      id="centres-blurb-title"
      title={title}
      actions={<CopyButton copying={copying} words={words} />}
      className="rounded-none"
    >
      <Paper className="flex-none px-6 py-5 select-all">{text}</Paper>
      {copying.failed ? (
        <WorkError>{words.cantCopy}</WorkError>
      ) : (
        <p className="text-[14px]/5 text-pretty text-(--deep)">{hint}</p>
      )}
    </PaperPanel>
  );
}
