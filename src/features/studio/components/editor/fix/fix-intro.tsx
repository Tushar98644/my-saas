"use client";

import { memo } from "react";
import { Button } from "@/components/ui/button";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import type { ResumeLint } from "@/features/resume/lib/lint/types";
import { countText } from "@/features/studio/components/count";
import { fixIssues } from "@/features/studio/components/otto";
import { OttoDisc, StepHead } from "@/features/studio/components/step-head";
import { useOpenFix, useStartFixAll } from "./fix-launcher";
import { useLintTotals, useWeakLines } from "../use-editor";

type Totals = ResumeLint["totals"];
type Editor = Messages["studioEditor"];

function totalsTags(
  t: Editor,
  format: Format,
  { bullets, withIssues, withNumbers }: Totals,
): string[] {
  return [
    countText(format, t.counts.lines, bullets),
    countText(format, t.counts.needWork, withIssues),
    countText(format, t.intro.withNumbers, withNumbers),
  ];
}

export const FixIntro = memo(function FixIntro({ resumeId }: { resumeId: string }) {
  const totals = useLintTotals(resumeId);
  const weak = useWeakLines(resumeId);
  const openFix = useOpenFix();
  const startFixAll = useStartFixAll();
  const lines = totals && totals.bullets > 0 ? totals : null;
  const { firstId, count } = weak;
  const settled = count > 0 || lines?.withIssues === 0;
  const t = useMessages("studioEditor");
  const format = useFormat();

  return (
    <StepHead
      art="line-checker"
      paint="iris"
      live={false}
      tags={lines ? totalsTags(t, format, lines) : undefined}
      message={settled ? fixIssues(t.otto, format, count) : t.otto.intro}
    >
      {firstId && count > 1 ? (
        <>
          <Button onClick={startFixAll} data-tour="studio-fix-all">
            <OttoDisc />
            {fmt(t.intro.fixAll, { count })}
          </Button>
          <Button variant="secondary" onClick={() => openFix(firstId)}>
            {t.intro.oneAtATime}
          </Button>
        </>
      ) : firstId ? (
        <Button onClick={() => openFix(firstId)} data-tour="studio-fix-all">
          <OttoDisc />
          {t.intro.fixOne}
        </Button>
      ) : null}
    </StepHead>
  );
});
