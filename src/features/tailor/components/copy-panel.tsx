"use client";

import { Check, X } from "lucide-react";
import { useId, useState, type ReactNode, type Ref } from "react";
import { countText } from "@/features/studio/components/count";
import { Button } from "@/components/ui/button";
import { useFormat, useMessages } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { ChangeSummary, ReorderPlan, TailorChoices } from "./apply";
import { CARD } from "./panel";

const ITEM = "flex flex-wrap items-start gap-x-2.5 py-2.5 text-[14px] leading-[22px] text-(--ink)";
export const COPY_LIST = "divide-y divide-(--line) border-y border-(--line)";

export function CopyBox({
  title,
  ref,
  children,
}: {
  title: string;
  ref?: Ref<HTMLElement>;
  children: ReactNode;
}) {
  const titleId = useId();
  return (
    <section
      ref={ref}
      aria-labelledby={titleId}
      className={cn(CARD, "flex flex-col gap-3 self-start p-4.5 lg:sticky lg:top-20")}
    >
      <h2 id={titleId} className="font-sans text-[16px] leading-[23px] font-semibold text-(--ink)">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function Ticked({ children }: { children: ReactNode }) {
  return (
    <li className={ITEM}>
      <Check aria-hidden className="mt-0.5 size-4.5 flex-none stroke-[2.6] text-(--paint-blue)" />
      {children}
    </li>
  );
}

export function Quiet({ children }: { children: ReactNode }) {
  return <p className="text-center text-[13px] leading-[19px] text-(--ink-3)">{children}</p>;
}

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
  const lines = Object.entries(choices.requirements).flatMap(([id, choice]) =>
    choice.kind === "line" ? [{ id, text: choice.line.text }] : [],
  );
  const reorder = plans.some(({ experienceId }) => choices.reorder[experienceId] !== false);
  const empty = plans.length === 0 && !summary && lines.length === 0;

  return (
    <CopyBox ref={ref} title={made ? t.ready : t.title}>
      {empty ? (
        <Quiet>{words.none}</Quiet>
      ) : (
        <ul className={COPY_LIST}>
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
                <div key={plan.experienceId} className="not-first:mt-1.5">
                  <b className="font-semibold text-(--ink)">{plan.label}</b>
                  {plan.movedUp.map((bullet) => (
                    <p key={bullet.id} className="mt-1.5">
                      {bullet.text}
                    </p>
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
            <Ticked key={line.id}>
              <q className="line-clamp-3 min-w-0 flex-1">{line.text}</q>
              <button
                type="button"
                aria-label={row.removeLine}
                title={row.removeLine}
                onClick={() => onRemove(line.id)}
                className="flex-none text-(--ink-2) hover:text-(--ink)"
              >
                <X aria-hidden className="mt-0.75 size-4" />
              </button>
            </Ticked>
          ))}
          {changes.skills > 0 ? (
            <Ticked>
              <span className="min-w-0 flex-1">
                {countText(format, words.skills, changes.skills)}
              </span>
            </Ticked>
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
        <Quiet>{t.note}</Quiet>
      )}
      {left ? <Quiet>{left}</Quiet> : null}
    </CopyBox>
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
    <li className={ITEM}>
      <label className="flex min-w-0 flex-1 cursor-pointer gap-2.5">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="mt-0.5 size-4.5 flex-none cursor-pointer accent-(--paint-blue)"
        />
        <span>{label}</span>
      </label>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={boxId}
        onClick={() => setOpen((now) => !now)}
        className="flex-none text-[13.5px] leading-[22px] text-(--ink-2) underline decoration-[#c9ccd8] underline-offset-3 hover:text-(--ink)"
      >
        {open ? t.hide : t.see}
        <span className="sr-only">: {label}</span>
      </button>
      <div
        id={boxId}
        hidden={!open}
        className="mt-2 max-h-55 basis-full [scrollbar-width:thin] overflow-y-auto rounded-[10px] bg-(--page) px-3 py-2.5 text-[13px] leading-[19px] text-(--ink-2)"
      >
        {children}
      </div>
    </li>
  );
}

// Phones and narrow windows: the same button stays in reach while the panel is out of view.
export function CopyBar({ made, onUse, onOpen }: CopyActions) {
  const { copy: t } = useMessages("studioTailor");
  return (
    <div className="sticky bottom-[max(12px,env(safe-area-inset-bottom))] z-10 lg:hidden">
      <Button size="lg" onClick={made ? onOpen : onUse} className="w-full">
        {made ? t.open : t.use}
      </Button>
    </div>
  );
}
