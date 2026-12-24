import type { ReactNode } from "react";
import { OttoNote } from "@/components/mascot/otto-note";
import { SiteButton } from "@/components/site/button";
import { Icon } from "@/components/site/icons";
import { k } from "@/components/site/kit";
import { Mark } from "@/features/tools/components/shared/drawn";
import { ANSWER_LIST, ANSWER_NOTE, Answer } from "@/features/tools/components/shared/workbench";
import { formatFor, type Format } from "@/i18n/intl";
import type { MatchCheck, MatchRow, MatchStatus } from "@/features/match-check/lib/check";
import {
  listedNote,
  matchHeadline,
  matchOtto,
  type MatchCheckMessages,
} from "@/features/match-check/lib/copy";
import type { Importance } from "@/features/match-check/lib/post";
import type { MatchScore } from "@/features/match-check/lib/score";
import { cn } from "@/lib/utils";
import { ScoreFixes, ScoreParts, ScoreRing, SkillCount } from "./match-score";

const MARK = { shown: "good", listed: "half", missing: "none" } as const;

export function SkillStatus({
  term,
  status,
  t,
  children,
}: {
  term: string;
  status: MatchStatus;
  t: MatchCheckMessages;
  children?: ReactNode;
}) {
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-2.5 text-[15px]/6">
      <span className="mt-0.5">
        <Mark kind={MARK[status]} />
      </span>
      <span className="font-medium break-words text-ink">{term}</span>
      <span
        className={cn(
          "text-[14px]/6 font-medium whitespace-nowrap",
          status === "missing" ? "text-paint-coral-ink" : "text-(--deep)",
        )}
      >
        {t.result.status[status]}
      </span>
      {children}
    </li>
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

function shared(rows: readonly MatchRow[]): MatchRow[][] {
  const same = new Map<string, MatchRow[]>();
  for (const row of rows) {
    const key = JSON.stringify([row.status, row.where?.text, row.where?.place]);
    same.set(key, [...(same.get(key) ?? []), row]);
  }
  return [...same.values()];
}

const BLOCK = "p-7 max-sm:p-4.5";

export type MatchResultProps = {
  check: MatchCheck;
  score: MatchScore | null;
  stale?: ReactNode;
  onPastePost: () => void;
  t: MatchCheckMessages;
  format?: Format;
};

export function MatchResult({
  check,
  score,
  stale,
  onPastePost,
  t,
  format = formatFor("en"),
}: MatchResultProps) {
  const words = t.result;
  const headline = matchHeadline(check, t, format);
  if (check.total === 0 || !score) {
    return (
      <Answer id="match-skills" title={headline} live={false}>
        <p className="max-w-prose text-[15px]/6 text-pretty text-muted">{words.noneBody}</p>
        <SiteButton className="self-start" onClick={onPastePost}>
          {words.noneAction}
        </SiteButton>
      </Answer>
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
  const hintAt = groups.find((group) => group.rows.some((row) => row.status === "missing"))?.key;
  const listed = listedNote(check.listed, t, format);
  return (
    <div className="flex flex-col gap-5 max-sm:gap-4">
      <section
        aria-labelledby="match-score"
        className={cn(k.panel, "grid overflow-clip lg:grid-cols-2")}
      >
        <div
          className={cn(BLOCK, "flex flex-col gap-6 bg-(--soft) [--track:var(--color-surface)]")}
        >
          <h2 id="match-score" className={k.bandTitle}>
            {t.score.title}
          </h2>
          <div className="grid items-center gap-x-9 gap-y-5 sm:grid-cols-[auto_minmax(0,1fr)]">
            <ScoreRing score={score} large t={t} format={format} />
            <div className="flex flex-col gap-4">
              <p className="font-display text-[28px]/[1.15] tracking-[-0.015em] text-balance text-ink">
                {t.score.bands[score.band]}
              </p>
              <SkillCount label={t.score.parts.must} count={check.must} t={t} format={format} />
              <SkillCount label={words.groups.nice} count={check.nice} t={t} format={format} />
            </div>
          </div>
          <OttoNote
            size="sm"
            className="mt-auto"
            live={Boolean(stale)}
            message={stale || matchOtto(check, t, format)}
          />
        </div>
        <div className={cn(BLOCK, "flex flex-col gap-4")}>
          <h3 className={k.bandTitle}>{t.score.fixesTitle}</h3>
          <ScoreFixes score={score} t={t} format={format} />
          {score.fixes.length > 0 ? <p className={ANSWER_NOTE}>{t.score.fixesNote}</p> : null}
        </div>
      </section>

      <Answer id="match-skills" title={headline} live={false}>
        <p className="max-w-[90ch] text-[15px]/6 text-pretty text-muted">
          {words.body} {listed}
        </p>
        <div
          className={cn(
            "grid gap-x-10 gap-y-7",
            groups.length + check.asks.length > 1 && "lg:grid-cols-2",
          )}
        >
          {groups.map(({ key, title, rows }) => (
            <section key={key} aria-label={title} className="flex flex-col gap-2.5">
              <h3 className="text-[16px]/6 font-semibold text-ink">{title}</h3>
              <ul className={ANSWER_LIST}>
                {shared(rows).map((same) => {
                  const [{ id, status, where }] = same as [MatchRow];
                  return (
                    <SkillStatus
                      key={id}
                      term={same.map((row) => row.term).join(", ")}
                      status={status}
                      t={t}
                    >
                      {where ? (
                        <p className="col-[2/-1] mt-0.5 text-[14px]/5 text-pretty text-muted">
                          {where.place}: <q>{where.text}</q>
                        </p>
                      ) : null}
                    </SkillStatus>
                  );
                })}
              </ul>
              {hintAt === key ? <p className={ANSWER_NOTE}>{words.missingHint}</p> : null}
            </section>
          ))}
          {check.asks.length > 0 ? (
            <section aria-label={words.asks.title} className="flex flex-col gap-2.5">
              <h3 className="text-[16px]/6 font-semibold text-ink">{words.asks.title}</h3>
              <ul className={ANSWER_LIST}>
                {check.asks.map((ask) => (
                  <li key={ask}>
                    <q>{ask}</q>
                  </li>
                ))}
              </ul>
              <p className={ANSWER_NOTE}>{words.asks.note}</p>
            </section>
          ) : null}
        </div>
      </Answer>

      <details className={cn(k.panel, "group overflow-clip")}>
        <summary
          className={cn(
            k.band,
            "cursor-pointer list-none focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-accent [&::-webkit-details-marker]:hidden",
          )}
        >
          <span className={k.bandTitle}>{t.score.howTitle}</span>
          <Icon
            name="plus"
            className="flex-none text-(--deep) transition-[rotate] duration-200 group-open:rotate-45"
          />
        </summary>
        <div className={BLOCK}>
          <ScoreParts score={score} t={t} format={format} />
        </div>
      </details>
    </div>
  );
}
