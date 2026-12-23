import { Circle, CircleCheck, TriangleExclamationPoint } from "lucide-react";
import { SiteButton } from "@/components/site/button";
import { Icon } from "@/components/site/icons";
import {
  ANSWER_LIST,
  AnswerPart,
  Workbench,
  WorkHalf,
} from "@/features/tools/components/shared/workbench";
import { cn } from "@/lib/utils";
import { formatFor, type Format } from "@/i18n/intl";
import type { MatchCheck, MatchRow, MatchStatus } from "@/features/match-check/lib/check";
import {
  countLine,
  listedNote,
  matchHeadline,
  type MatchCheckMessages,
} from "@/features/match-check/lib/copy";
import type { Importance } from "@/features/match-check/lib/post";
import type { MatchScore } from "@/features/match-check/lib/score";
import { ScoreFixes, ScoreParts, ScoreValue } from "./match-score";

const STATUS_ICON = { shown: CircleCheck, listed: TriangleExclamationPoint, missing: Circle };

// Blue only for a skill a line shows; the other two say in words what is missing.
function Status({ status, label }: { status: MatchStatus; label: string }) {
  const Icon = STATUS_ICON[status];
  return (
    <span className="inline-flex flex-none items-center gap-1.5 text-[14px]/6 font-medium whitespace-nowrap text-muted">
      <Icon className={cn("size-3.5", status === "shown" && "text-accent")} aria-hidden />
      {label}
    </span>
  );
}

const ORDER: Record<MatchStatus, number> = { missing: 0, listed: 1, shown: 2 };

type GroupKey = keyof MatchCheckMessages["result"]["groups"];
type Group = { importance: Importance; key: GroupKey };

const SORTED_GROUPS: readonly Group[] = [
  { importance: "must", key: "must" },
  { importance: "nice", key: "nice" },
  { importance: null, key: "alsoNamed" },
];
const ONE_GROUP: readonly Group[] = [{ importance: null, key: "all" }];

// Skills with the same status, found in the same line, share a row: the line is quoted once.
function shared(rows: readonly MatchRow[]): MatchRow[][] {
  const same = new Map<string, MatchRow[]>();
  for (const row of rows) {
    const key = JSON.stringify([row.status, row.where?.text, row.where?.place]);
    same.set(key, [...(same.get(key) ?? []), row]);
  }
  return [...same.values()];
}

export function RowItem({ rows, t }: { rows: readonly MatchRow[]; t: MatchCheckMessages }) {
  const [{ status, where }] = rows as [MatchRow];
  return (
    <li className="flex flex-col gap-1">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 text-sm/6 font-medium break-words text-ink">
          {rows.map((row) => row.term).join(", ")}
        </p>
        <Status status={status} label={t.result.status[status]} />
      </div>
      {where ? (
        <p className="text-[14px]/5 text-pretty text-muted">
          {where.place}: <q>{where.text}</q>
        </p>
      ) : null}
    </li>
  );
}

export type MatchResultProps = {
  check: MatchCheck;
  // The score out of 100 and its breakdown (score.ts); none for a post naming no skills.
  score: MatchScore | null;
  // Brings the reader back to the post when it names nothing Otto knows.
  onPastePost: () => void;
  t: MatchCheckMessages;
  format?: Format;
};

export function MatchResult({
  check,
  score,
  onPastePost,
  t,
  format = formatFor("en"),
}: MatchResultProps) {
  const words = t.result;
  const headline = matchHeadline(check, t, format);
  if (check.total === 0 || !score) {
    return (
      <Workbench wide>
        <WorkHalf id="match-skills" title={headline}>
          <p className="max-w-prose text-sm/6 text-pretty text-muted">{words.noneBody}</p>
          <SiteButton variant="ghost" className="self-start" onClick={onPastePost}>
            {words.noneAction}
          </SiteButton>
        </WorkHalf>
      </Workbench>
    );
  }

  const groups = (check.sorted ? SORTED_GROUPS : ONE_GROUP)
    .map((group) => ({
      ...group,
      title: words.groups[group.key],
      rows: check.rows
        .filter((row) => row.importance === group.importance)
        .sort((a, b) => ORDER[a.status] - ORDER[b.status]),
    }))
    .filter((group) => group.rows.length > 0);
  // The hint goes under the first group with a gap, once.
  const hintAt = groups.find((group) => group.rows.some((row) => row.status === "missing"))?.key;
  const counts = [
    countLine(words.groups.must, check.must, t, format),
    countLine(words.groups.nice, check.nice, t, format),
  ].filter((line) => line !== null);
  const listed = listedNote(check.listed, t, format);
  return (
    <Workbench>
      <WorkHalf id="match-score" title={t.score.title}>
        <ScoreValue score={score} t={t} format={format} />
        <AnswerPart
          title={t.score.fixesTitle}
          note={score.fixes.length > 0 ? t.score.fixesNote : null}
        >
          <ScoreFixes score={score} t={t} format={format} />
        </AnswerPart>
        {check.asks.length > 0 ? (
          <AnswerPart title={words.asks.title} note={words.asks.note}>
            <ul className={ANSWER_LIST}>
              {check.asks.map((ask) => (
                <li key={ask}>
                  <q>{ask}</q>
                </li>
              ))}
            </ul>
          </AnswerPart>
        ) : null}
        <details className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 rounded-lg text-sm font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
            {t.score.howTitle}
            <Icon
              name="plus"
              className="flex-none text-muted transition-[rotate] duration-200 group-open:rotate-45"
            />
          </summary>
          <ScoreParts score={score} t={t} format={format} />
        </details>
      </WorkHalf>
      <WorkHalf id="match-skills" title={headline}>
        <div className="flex flex-col gap-2 text-sm/6 text-pretty text-muted">
          <p>{words.body}</p>
          {counts.length > 0 ? (
            <p className="flex flex-wrap gap-x-5 gap-y-1 font-medium text-ink tabular-nums">
              {counts.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </p>
          ) : null}
          {listed ? <p>{listed}</p> : null}
        </div>
        {groups.map(({ key, title, rows }) => (
          <AnswerPart key={key} title={title} note={hintAt === key ? words.missingHint : null}>
            <ul className={ANSWER_LIST}>
              {shared(rows).map((same) => (
                <RowItem key={same[0]!.id} rows={same} t={t} />
              ))}
            </ul>
          </AnswerPart>
        ))}
      </WorkHalf>
    </Workbench>
  );
}
