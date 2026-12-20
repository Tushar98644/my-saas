"use client";

import { countText } from "@/components/studio/count";
import { Button } from "@/components/ui/button";
import { useFormat, useMessages } from "@/i18n/client";
import type { FixFirst } from "@/lib/tailor/reasons";
import { ResultSection } from "./result-section";
import s from "./tailor.module.css";

// Everything worth knowing that isn't a question, out of the way until asked for.
export function Tips({
  tips,
  notes,
  onJump,
}: {
  tips: readonly FixFirst[];
  notes: readonly string[];
  onJump: (bulletId: string) => void;
}) {
  const { results: t, row } = useMessages("studioTailor");
  const format = useFormat();
  const count = tips.length + notes.length;
  if (count === 0) return null;
  return (
    <ResultSection title={t.tips} meta={countText(format, t.tipCount, count)}>
      <ul className={s.tips}>
        {tips.map(({ key, title, reason, action }) => (
          <li key={key}>
            <b>{title}</b>
            <p>{reason}</p>
            {action.kind === "line" ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onJump(action.bulletId)}
                className="-ml-2"
              >
                {row.showLine}
              </Button>
            ) : null}
          </li>
        ))}
        {notes.map((note) => (
          <li key={note}>
            <p>{note}</p>
          </li>
        ))}
      </ul>
    </ResultSection>
  );
}
