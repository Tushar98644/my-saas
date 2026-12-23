import { k } from "@/components/site/kit";
import {
  ANSWER_LIST,
  AnswerPart,
  Workbench,
  WorkHalf,
} from "@/features/tools/components/shared/workbench";
import type { MatchCheck, MatchRow } from "@/features/match-check/lib/check";
import type { MatchCheckMessages } from "@/features/match-check/lib/copy";
import type { MatchScore } from "@/features/match-check/lib/score";
import type { Format } from "@/i18n/intl";
import { RowItem } from "./match-result";
import { ScoreFixes, ScoreValue } from "./match-score";

export type Example = { score: MatchScore; rows: MatchRow[] };

// A few lines of the sample's own result, for the page to print before anyone has checked anything: the changes worth
// most, and a skill of each status.
export function exampleOf({
  check,
  score,
}: {
  check: MatchCheck;
  score: MatchScore | null;
}): Example {
  if (!score) throw new Error("The sample has no score");
  const rows = (["missing", "listed", "shown"] as const).flatMap(
    (status) => check.rows.find((row) => row.status === status) ?? [],
  );
  return { score: { ...score, parts: [], fixes: score.fixes.slice(0, 2) }, rows };
}

// What a check will show, in the result's own layout and marked as an example.
export function MatchExample({
  example,
  t,
  format,
}: {
  example: Example;
  t: MatchCheckMessages;
  format: Format;
}) {
  return (
    <section aria-labelledby="example-title" className="mt-8 flex flex-col gap-4 max-sm:mt-6">
      <h2 id="example-title" className={k.h2}>
        {t.example}
      </h2>
      <Workbench>
        <WorkHalf id="example-score" title={t.score.title}>
          <ScoreValue score={example.score} example t={t} format={format} />
          <AnswerPart title={t.score.fixesTitle}>
            <ScoreFixes score={example.score} t={t} format={format} />
          </AnswerPart>
        </WorkHalf>
        <WorkHalf id="example-skills" title={t.result.groups.all}>
          <ul className={ANSWER_LIST}>
            {example.rows.map((row) => (
              <RowItem key={row.id} rows={[row]} t={t} />
            ))}
          </ul>
        </WorkHalf>
      </Workbench>
    </section>
  );
}
