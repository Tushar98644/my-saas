"use client";

import { Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { OttoMark } from "@/components/site/otto-mark";
import { countText } from "@/components/studio/count";
import { Button } from "@/components/ui/button";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { RequirementRow } from "@/lib/tailor/requirements";
import { AddLineForm } from "./add-line-form";
import type { LineTarget, RequirementChoice } from "./apply";
import { asksAbout, nameOf } from "./requirement-names";
import s from "./tailor.module.css";
import type { Writing } from "./use-writing";

type Choices = Readonly<Record<string, RequirementChoice>>;

export type QuestionsProps = {
  rows: readonly RequirementRow[];
  choices: Choices;
  targets: LineTarget[];
  writing: Writing;
  // The one picked from the skills below; null takes them in order.
  asked: string | null;
  onAsk: (rowId: string | null) => void;
  onChoice: (rowId: string, choice: RequirementChoice) => void;
};

// What the post asks for and the resume doesn't show, one short question at a time, must-haves first.
export function Questions({
  rows,
  choices,
  targets,
  writing,
  asked,
  onAsk,
  onChoice,
}: QuestionsProps) {
  const t = useMessages("studioTailor").questions;
  const format = useFormat();
  // Fixed when the step opens, so the count never jumps while answering.
  const [ids] = useState(() =>
    (["must", "nice"] as const).flatMap((importance) =>
      rows
        .filter((row) => row.importance === importance && (asksAbout(row) || choices[row.id]))
        .map(({ id }) => id),
    ),
  );
  const [skipped, setSkipped] = useState<ReadonlySet<string>>(() => new Set());
  const [adding, setAdding] = useState<string | null>(null);
  const open = (id: string) => {
    const row = rows.find((item) => item.id === id);
    return row && asksAbout(row) && !choices[id] ? row : null;
  };
  const waiting = ids.filter((id) => !skipped.has(id) && open(id));
  const row = (asked ? open(asked) : null) ?? (waiting[0] ? open(waiting[0]) : null);
  const left = ids.filter((id) => skipped.has(id) && open(id)).length;

  // An answered question leaves with the focus on it, so the next one takes it.
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = row?.id ?? null;
  const seen = useRef(shown);
  useEffect(() => {
    if (seen.current === shown) return;
    seen.current = shown;
    if (asked || document.activeElement === document.body) heading.current?.focus();
  }, [shown, asked]);

  if (!row) {
    return (
      <section className={s.ask} data-done="">
        <span aria-hidden className={s.face}>
          <OttoMark className="size-7" />
        </span>
        <div className={s.askWords}>
          <h2 ref={heading} tabIndex={-1}>
            {rows.length === 0 ? t.unclear : ids.length === 0 ? t.nothing : t.done}
          </h2>
          <p>{left > 0 ? countText(format, t.skipped, left) : t.doneNote}</p>
          {left > 0 ? (
            <Button
              size="sm"
              variant="secondary"
              className="mt-2 self-start"
              onClick={() => setSkipped(new Set())}
            >
              {t.again}
            </Button>
          ) : null}
        </div>
      </section>
    );
  }

  const name = nameOf(row);
  const at = ids.indexOf(row.id) + 1;
  const listed = row.status === "listed";
  const next = () => {
    setAdding(null);
    onAsk(null);
  };
  return (
    <section className={s.ask} aria-labelledby="tailor-question">
      <span aria-hidden className={s.face}>
        <OttoMark className="size-7" />
      </span>
      <div className={s.askWords}>
        <div className={s.askTop}>
          <span>{fmt(t.count, { n: Math.max(1, at), total: ids.length })}</span>
          <span aria-hidden className={s.steps}>
            {ids.map((id) => (
              <i
                key={id}
                data-on={open(id) ? undefined : true}
                data-now={id === row.id || undefined}
              />
            ))}
          </span>
        </div>
        <h2 id="tailor-question" ref={heading} tabIndex={-1}>
          {listed ? fmt(t.listed, { name }) : row.ask}
        </h2>
        {row.text.trim().toLowerCase() === name.toLowerCase() ? null : (
          <p className={s.post}>{fmt(t.postSays, { text: row.text })}</p>
        )}
        {adding === row.id ? (
          <div className={s.answer}>
            <AddLineForm
              key={row.id}
              requirement={row}
              targets={targets}
              writing={writing}
              onAdd={(line) => {
                onChoice(row.id, { kind: "line", line });
                next();
              }}
              onCancel={() => setAdding(null)}
            />
          </div>
        ) : (
          <div className={s.answers}>
            <Button size="sm" onClick={() => setAdding(row.id)}>
              <Check aria-hidden />
              {listed ? t.add : t.yes}
            </Button>
            {listed ? null : (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  onChoice(row.id, { kind: "no" });
                  next();
                }}
              >
                {t.no}
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setSkipped((ids) => new Set(ids).add(row.id));
                next();
              }}
            >
              {t.skip}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
