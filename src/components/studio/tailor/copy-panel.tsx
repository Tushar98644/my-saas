"use client";

import { Check, X } from "lucide-react";
import { useId, useState, type ReactNode, type Ref } from "react";
import { countText } from "@/components/studio/count";
import { Button } from "@/components/ui/button";
import { useFormat, useMessages } from "@/i18n/client";
import type { ChangeSummary, ReorderPlan, TailorChoices } from "./apply";
import s from "./tailor.module.css";

export type CopyActions = { made: boolean; onUse: () => void; onOpen: () => void };

export type CopyPanelProps = CopyActions & {
  changes: ChangeSummary;
  choices: TailorChoices;
  plans: readonly ReorderPlan[];
  summary: string;
  onChoices: (choices: TailorChoices) => void;
  onRemove: (rowId: string) => void;
  left?: string | null;
  ref?: Ref<HTMLElement>;
};

// What's different in the resume for this job, each change one tick, and the one button that makes it.
export function CopyPanel({
  made,
  changes,
  choices,
  plans,
  summary,
  onUse,
  onOpen,
  onChoices,
  onRemove,
  left = null,
  ref,
}: CopyPanelProps) {
  const { copy: t, changes: words, row } = useMessages("studioTailor");
  const format = useFormat();
  const titleId = useId();
  const lines = Object.entries(choices.requirements).flatMap(([id, choice]) =>
    choice.kind === "line" ? [{ id, text: choice.line.text }] : [],
  );
  const reorder = plans.some(({ experienceId }) => choices.reorder[experienceId] !== false);
  const empty = plans.length === 0 && !summary && lines.length === 0;

  return (
    <section ref={ref} aria-labelledby={titleId} className={s.copy}>
      <h2 id={titleId}>{made ? t.ready : t.title}</h2>
      {empty ? (
        <p className={s.quiet}>{words.none}</p>
      ) : (
        <ul>
          {plans.length > 0 ? (
            <Change
              label={t.bestFirst}
              checked={reorder}
              onChange={(on) =>
                onChoices({
                  ...choices,
                  reorder: Object.fromEntries(plans.map((plan) => [plan.experienceId, on])),
                })
              }
            >
              {plans.map((plan) => (
                <div key={plan.experienceId}>
                  <b>{plan.label}</b>
                  {plan.movedUp.map((bullet) => (
                    <p key={bullet.id}>{bullet.text}</p>
                  ))}
                </div>
              ))}
            </Change>
          ) : null}
          {summary ? (
            <Change
              label={t.summary}
              checked={choices.useSummary}
              onChange={(useSummary) => onChoices({ ...choices, useSummary })}
            >
              <p>{summary}</p>
            </Change>
          ) : null}
          {lines.map((line) => (
            <li key={line.id}>
              <Check aria-hidden className={s.tick} />
              <q>{line.text}</q>
              <button
                type="button"
                aria-label={row.removeLine}
                title={row.removeLine}
                onClick={() => onRemove(line.id)}
              >
                <X aria-hidden />
              </button>
            </li>
          ))}
          {changes.skills > 0 ? (
            <li>
              <Check aria-hidden className={s.tick} />
              <span>{countText(format, words.skills, changes.skills)}</span>
            </li>
          ) : null}
        </ul>
      )}
      <Button size="lg" onClick={made ? onOpen : onUse} className="w-full">
        {made ? t.open : t.use}
      </Button>
      {made ? (
        <Button size="sm" variant="ghost" onClick={onUse} className="w-full">
          {t.another}
        </Button>
      ) : (
        <p className={s.quiet}>{t.note}</p>
      )}
      {left ? <p className={s.quiet}>{left}</p> : null}
    </section>
  );
}

function Change({
  label,
  checked,
  onChange,
  children,
}: {
  label: string;
  checked: boolean;
  onChange: (on: boolean) => void;
  children: ReactNode;
}) {
  const { copy: t } = useMessages("studioTailor");
  const [open, setOpen] = useState(false);
  const boxId = useId();
  return (
    <li>
      <label>
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span>{label}</span>
      </label>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={boxId}
        onClick={() => setOpen((now) => !now)}
        className={s.see}
      >
        {open ? t.hide : t.see}
        <span className="sr-only">: {label}</span>
      </button>
      <div id={boxId} hidden={!open} className={s.preview}>
        {children}
      </div>
    </li>
  );
}

// Phones and narrow windows: the same button stays in reach while the panel is out of view.
export function CopyBar({ made, onUse, onOpen }: CopyActions) {
  const { copy: t } = useMessages("studioTailor");
  return (
    <div className={s.copyBar}>
      <Button size="lg" onClick={made ? onOpen : onUse} className="w-full">
        {made ? t.open : t.use}
      </Button>
    </div>
  );
}
