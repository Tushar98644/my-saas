"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { RowReason } from "@/lib/tailor/reasons";
import type { RequirementRow, ScreenerCounts } from "@/lib/tailor/requirements";
import type { RequirementChoice } from "./apply";
import { FitCard, type FitState } from "./fit-card";
import { asksAbout, nameOf } from "./requirement-names";
import s from "./tailor.module.css";

export type FitPanelProps = {
  rows: readonly RequirementRow[];
  counts: ScreenerCounts;
  reasons: Readonly<Record<string, RowReason>>;
  choices: Readonly<Record<string, RequirementChoice>>;
  onAsk: (rowId: string) => void;
  onUndo: (rowId: string) => void;
  onJump: (bulletId: string) => void;
};

const STATE: Record<RequirementRow["status"], FitState> = {
  proven: "on",
  listed: "listed",
  missing: "off",
  declined: "off",
};

// What the post asks for at a glance. A skill that shows opens the line that shows it; one that doesn't is asked above.
export function FitPanel({ rows, counts, reasons, choices, onAsk, onUndo, onJump }: FitPanelProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  if (rows.length === 0) return null;
  const must = counts.must.total > 0;
  const asks = (id: string) => {
    const row = rows.find((item) => item.id === id);
    return row !== undefined && asksAbout(row) && !choices[id];
  };
  const opened = rows.find(({ id }) => id === openId) ?? null;
  return (
    <FitCard
      kind={must ? "must" : "nice"}
      items={rows.map((row) => ({
        id: row.id,
        name: nameOf(row),
        title: row.text,
        state: STATE[row.status],
        extra: must && row.importance !== "must",
      }))}
      openId={openId}
      asks={asks}
      onPick={(id) => {
        setOpenId(asks(id) || openId === id ? null : id);
        if (asks(id)) onAsk(id);
      }}
    >
      {opened ? (
        <Detail
          row={opened}
          reason={reasons[opened.id]}
          choice={choices[opened.id]}
          onUndo={() => {
            onUndo(opened.id);
            setOpenId(null);
          }}
          onJump={onJump}
        />
      ) : null}
    </FitCard>
  );
}

function Detail({
  row,
  reason,
  choice,
  onUndo,
  onJump,
}: {
  row: RequirementRow;
  reason: RowReason | undefined;
  choice: RequirementChoice | undefined;
  onUndo: () => void;
  onJump: (bulletId: string) => void;
}) {
  const { row: t } = useMessages("studioTailor");
  const line = row.proof.line;
  const added = choice?.kind === "line" ? choice.line.text : null;
  const bulletId = added ? null : (line?.bulletId ?? null);
  return (
    <div className={s.detail}>
      {choice?.kind === "no" ? (
        <p>{t.staysOff}</p>
      ) : added || line ? (
        <>
          <q>{added ?? line?.text}</q>
          <p>
            {added && row.status !== "proven"
              ? fmt(t.unproven, { name: nameOf(row) })
              : added
                ? t.newLine
                : line?.place}
          </p>
        </>
      ) : (
        <p>{reason?.text}</p>
      )}
      {choice ? (
        <Button size="sm" variant="ghost" onClick={onUndo} className="-ml-2 self-start">
          {choice.kind === "no" ? t.changeAnswer : t.removeLine}
        </Button>
      ) : bulletId ? (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => onJump(bulletId)}
          className="-ml-2 self-start"
        >
          {t.showLine}
        </Button>
      ) : null}
    </div>
  );
}
