"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from "react";
import { roomForTailoredCopy } from "@/features/account/components/upgrade/pro-tools";
import { toast } from "@/components/ui/toast";
import type { Resume } from "@/features/resume/lib/schema";
import { resumeTitle } from "@/features/resume/lib/ops";
import { useStudioStore } from "@/features/resume/lib/store/resume-store";
import { keepEdit, keepWriting } from "@/features/letters/lib/client";
import { useMessages } from "@/i18n/client";
import { DemoNote } from "@/features/studio/components/demo-note";
import {
  applyTailorChoices,
  lineTargets,
  reorderPlans,
  summarizeChoices,
  tailorMeta,
  type RequirementChoice,
  type TailorChoices,
} from "../apply";
import { ApplyKit } from "../apply-kit";
import { saveLetterOnCopy } from "../letter/copy-letter";
import { CopyBar, CopyPanel } from "../copy-panel";
import { FitPanel } from "./fit-panel";
import { jumpToLine } from "../jump";
import { APPLY_KIT_ID, takeLetterRequest } from "../letter/letter-request";
import { RESULTS, RESULTS_MAIN } from "../panel";
import { Questions } from "../questions";
import { revealSection } from "../reveal";
import type { Screener } from "../screener";
import { loadResult, saveTailorResult, type SavedResult, type SavedWriting } from "../session";
import { Tips } from "./tips";
import { useInView } from "../use-in-view";
import type { ResultPatch } from "../use-tailor";
import { useWriting } from "../letter/use-writing";

export type TailorResultsProps = {
  source: Resume;
  saved: SavedResult;
  choices: TailorChoices;
  screener: Screener;
  onPatch: (patch: ResultPatch) => void;
  beforeApply?: ReactNode;
  // How many tailored versions Free has left; none on a paid plan.
  left?: string | null;
};

export function TailorResults({
  source,
  saved,
  choices,
  screener,
  onPatch,
  beforeApply,
  left = null,
}: TailorResultsProps) {
  const createTailoredCopy = useStudioStore((s) => s.createTailoredCopy);
  const setActive = useStudioStore((s) => s.setActive);
  const setStep = useStudioStore((s) => s.setStep);
  const copy = useStudioStore((s) => (saved.copyId ? s.resumes[saved.copyId] : undefined));
  const { result, job } = saved;
  const writing = useWriting(source, job);
  const studio = useMessages("studio");
  const t = useMessages("studioTailor");
  const panelRef = useRef<HTMLElement>(null);
  const panelInView = useInView(panelRef);
  const [asked, setAsked] = useState<string | null>(null);

  const plans = useMemo(() => reorderPlans(source, result, t.reasons), [source, result, t]);
  const targets = useMemo(() => lineTargets(source, t.reasons), [source, t]);
  const preview = useMemo(
    () => applyTailorChoices(source, result, choices),
    [source, result, choices],
  );
  const changes = summarizeChoices(source, result, choices);
  const jump = (bulletId: string) => jumpToLine(source.id, bulletId);

  const setChoices = (next: TailorChoices) => onPatch({ choices: next });
  function answerRequirement(id: string, choice: RequirementChoice | null) {
    const requirements = { ...choices.requirements };
    if (choice) requirements[id] = choice;
    else delete requirements[id];
    setChoices({ ...choices, requirements });
  }

  function keep(text: SavedWriting) {
    return keepWriting({
      kind: "letter",
      resumeId: source.id,
      resumeTitle: resumeTitle(source),
      company: job.company,
      role: job.title,
      jobUrl: job.posting?.url ?? job.link ?? "",
      text: text.text,
      warnings: text.warnings,
      demo: text.demo,
    });
  }

  async function writeLetter() {
    const letter = await writing.letter(preview);
    if (!letter) return;
    const kept = await keep(letter);
    const written = kept ? { ...letter, savedId: kept.id } : letter;
    onPatch({ letter: written });
    // A copy made while Otto wrote closed this step, so only the stored result knows it and can still take the letter.
    const stored = loadResult(source.id);
    const newest = stored?.id === saved.id ? stored : saved;
    if (newest === stored) saveTailorResult({ ...newest, letter: written });
    saveLetterOnCopy(newest.copyId, letter.text);
  }

  const writeRequestedLetter = useEffectEvent(() => {
    revealSection(APPLY_KIT_ID);
    void writeLetter();
  });
  useEffect(() => {
    if (saved.copyId && !saved.letter && takeLetterRequest(saved.copyId)) writeRequestedLetter();
  }, [saved.copyId, saved.letter]);

  async function makeCopy() {
    if (!(await roomForTailoredCopy())) return;
    const meta = tailorMeta(result, job, saved.letter?.text);
    const id = createTailoredCopy(source.id, meta, (fresh) =>
      applyTailorChoices(fresh, result, choices),
    );
    if (!id || !useStudioStore.getState().resumes[id]) {
      toast({ title: t.results.gone, description: t.results.goneNote, variant: "error" });
      return;
    }
    // The copy is the open resume now, so this step opens anew on it (opening.ts) and reads its result from storage.
    saveTailorResult({ ...saved, choices, copyId: id });
    onPatch({ copyId: id });
    setStep("download");
  }

  const actions = {
    made: copy !== undefined,
    onUse: () => void makeCopy(),
    onOpen: () => {
      if (!copy) return;
      setActive(copy.id);
      setStep("download");
    },
  };

  return (
    <section aria-label={t.results.label} className={RESULTS}>
      {saved.demo ? (
        <div className="col-span-full">
          <DemoNote text={studio.demoNote} />
        </div>
      ) : null}
      <div className={RESULTS_MAIN}>
        <Questions
          rows={screener.rows}
          choices={choices.requirements}
          targets={targets}
          writing={writing}
          asked={asked}
          onAsk={setAsked}
          onChoice={answerRequirement}
        />
        <FitPanel
          rows={screener.rows}
          counts={screener.counts}
          reasons={screener.reasons}
          choices={choices.requirements}
          onAsk={setAsked}
          onUndo={(id) => answerRequirement(id, null)}
          onJump={jump}
        />
        {beforeApply ? (
          <div className="empty:hidden [&_h3]:text-[15px] [&_h3]:leading-[22px] [&_h3]:tracking-normal [&>section]:rounded-[18px] [&>section]:border [&>section]:border-(--line) [&>section]:bg-white [&>section]:px-5 [&>section]:py-4">
            {beforeApply}
          </div>
        ) : null}
        <ApplyKit
          letter={saved.letter}
          writing={writing}
          pdfResume={copy ?? preview}
          company={tailorMeta(result, job).company}
          onWrite={() => void writeLetter()}
          onEdit={(text) => saved.letter && onPatch({ letter: { ...saved.letter, text } })}
          onSettle={() => {
            saveLetterOnCopy(saved.copyId, saved.letter?.text ?? "");
            keepEdit(saved.letter?.savedId, saved.letter?.text ?? "");
          }}
        />
        <Tips tips={screener.tips} notes={result.notes} onJump={jump} />
      </div>
      <CopyPanel
        ref={panelRef}
        {...actions}
        changes={changes}
        choices={choices}
        plans={plans}
        summary={result.summary.trim()}
        onChoices={setChoices}
        onRemove={(id) => answerRequirement(id, null)}
        left={left}
      />
      {panelInView ? null : <CopyBar {...actions} />}
      {writing.dialogs}
    </section>
  );
}
