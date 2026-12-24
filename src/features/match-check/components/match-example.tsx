import { ExamplePanel } from "@/features/tools/components/shared/workbench";
import type { MatchCheck, MatchCount, MatchRow } from "@/features/match-check/lib/check";
import type { MatchCheckMessages } from "@/features/match-check/lib/copy";
import type { MatchScore } from "@/features/match-check/lib/score";
import type { Format } from "@/i18n/intl";
import { SkillStatus } from "./match-result";
import { ScoreFixes, ScoreRing, SkillCount } from "./match-score";

export type Example = {
  score: MatchScore;
  must: MatchCount;
  rows: Pick<MatchRow, "id" | "term" | "status">[];
};

export function exampleOf({
  check,
  score,
}: {
  check: MatchCheck;
  score: MatchScore | null;
}): Example {
  if (!score) throw new Error("The sample has no score");
  const rows = (["shown", "listed", "missing"] as const).flatMap((wanted) => {
    const row = check.rows.find(({ status }) => status === wanted);
    return row ? [{ id: row.id, term: row.term, status: row.status }] : [];
  });
  return {
    score: { ...score, parts: [], fixes: score.fixes.slice(0, 2) },
    must: check.must,
    rows,
  };
}

export function MatchExample({
  example: { score, must, rows },
  t,
  format,
}: {
  example: Example;
  t: MatchCheckMessages;
  format: Format;
}) {
  return (
    <ExamplePanel id="example-title" title={t.example}>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-5">
        <ScoreRing score={score} t={t} format={format} />
        <SkillCount label={t.score.parts.must} count={must} t={t} format={format} />
      </div>
      <ul className="flex flex-col gap-2 border-t border-border pt-3.5">
        {rows.map(({ id, term, status }) => (
          <SkillStatus key={id} term={term} status={status} t={t} />
        ))}
      </ul>
      <div className="border-t border-border pt-3.5">
        <h3 className="mb-2 text-[15px]/6 font-semibold text-ink">{t.score.fixesTitle}</h3>
        <ScoreFixes score={score} t={t} format={format} />
      </div>
    </ExamplePanel>
  );
}
