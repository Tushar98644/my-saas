"use client";

import { useMe } from "@/features/account/components/use-me";
import { useMessages } from "@/i18n/client";
import { LetterPanel, type LetterPanelProps } from "./letter/letter-panel";
import { APPLY_KIT_ID } from "./letter/letter-request";
import { ResultSection } from "./results/result-section";
import { useOtto } from "@/components/mascot/use-otto";

export function ApplyKit(props: LetterPanelProps) {
  const { user, me, loading } = useMe();
  const otto = useOtto();
  const allowance = loading
    ? null
    : otto.writing(user?.plan, me?.usage?.letter, me?.period, me?.billing.trial !== false);
  const t = useMessages("studioTailor").kit;
  return (
    <ResultSection
      id={APPLY_KIT_ID}
      title={t.title}
      meta={props.letter ? t.letterWritten : undefined}
    >
      <LetterPanel {...props} />
      {allowance ? <p className="text-sm text-subtle">{allowance}</p> : null}
    </ResultSection>
  );
}
