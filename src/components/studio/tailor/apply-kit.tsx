"use client";

import { useMe } from "@/components/account/use-me";
import { useMessages } from "@/i18n/client";
import type { Resume } from "@/lib/resume/schema";
import { LetterPanel } from "./letter-panel";
import { APPLY_KIT_ID } from "./letter-request";
import { ResultSection } from "./result-section";
import { useOtto } from "@/components/mascot/use-otto";
import type { SavedWriting } from "./session";
import type { Writing } from "./use-writing";

export type ApplyKitProps = {
  letter: SavedWriting | undefined;
  writing: Writing;
  pdfResume: Resume;
  company: string;
  onWriteLetter: () => void;
  onEditLetter: (text: string) => void;
  onSettleLetter: () => void;
};

export function ApplyKit(props: ApplyKitProps) {
  const { user, me, loading } = useMe();
  const otto = useOtto();
  const allowance = loading
    ? null
    : otto.writing(user?.plan, me?.usage?.letter, me?.period, me?.billing.trial !== false);
  const t = useMessages("studioTailor").kit;
  return (
    <ResultSection id={APPLY_KIT_ID} title={t.title} meta={props.letter ? t.letterWritten : t.meta}>
      <p className="text-sm text-muted">{t.note}</p>
      <LetterPanel
        letter={props.letter}
        writing={props.writing}
        pdfResume={props.pdfResume}
        company={props.company}
        onWrite={props.onWriteLetter}
        onEdit={props.onEditLetter}
        onSettle={props.onSettleLetter}
      />
      {allowance ? <p className="text-sm text-subtle">{allowance}</p> : null}
    </ResultSection>
  );
}
