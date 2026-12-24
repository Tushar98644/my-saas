import type { ReactNode } from "react";
import { Count } from "@/features/tools/components/shared/answer-parts";
import { Bars, Mark } from "@/features/tools/components/shared/drawn";
import { ANSWER_LIST, ANSWER_NOTE, AnswerPart } from "@/features/tools/components/shared/workbench";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import type en from "@/data/texts/en/job-post-checker.json";
import {
  POST_CHECK_LIMITS,
  type PostCheck,
  type SkillShare,
  type YearsComparison,
} from "@/features/jobs/lib/facts/post-check-types";
import { cn } from "@/lib/utils";

export type PostCheckerWords = Pick<typeof en, "tool" | "families" | "levels">;
type ResultWords = PostCheckerWords["tool"]["result"];

export type Compared = { check: PostCheck; asked: number | null; posted: boolean };

const BUCKETS = ["upToOne", "two", "threeToFour", "fivePlus"] as const;
const bucketOf = (years: number) =>
  years < 2 ? "upToOne" : years < 3 ? "two" : years < 5 ? "threeToFour" : "fivePlus";

const percent = (format: Format, share: number) => format.number(share / 100, { style: "percent" });

function Years({
  years,
  asked,
  posted,
  example,
  t,
  format,
}: {
  years: YearsComparison;
  asked: number | null;
  posted: boolean;
  example: boolean;
  t: ResultWords["years"];
  format: Format;
}) {
  const own = posted ? bucketOf(asked ?? 0) : null;
  const naming = `${fmt(t.naming, { share: percent(format, years.naming) })} ${
    years.median === null ? t.noMedian : format.plural(t.median, years.median)
  }`;
  return (
    <AnswerPart title={t.title} note={example ? null : naming}>
      {posted ? (
        <p className="text-[15px]/6 text-pretty text-ink">
          {asked === null ? t.none : format.plural(t.asked, asked)}{" "}
          {years.atLeastAsked === null || example
            ? null
            : fmt(t.atLeast, { share: percent(format, years.atLeastAsked) })}
        </p>
      ) : null}
      <ul className="grid grid-cols-[auto_minmax(15%,1fr)_auto] gap-x-3.5 gap-y-2 text-[15px]/6">
        {BUCKETS.map((bucket) => (
          <li
            key={bucket}
            className={cn(
              "col-span-3 grid grid-cols-subgrid items-center text-ink",
              bucket === own && "font-semibold",
            )}
          >
            <span>{t.buckets[bucket]}</span>
            <Bars
              on={years.buckets[bucket]}
              of={100}
              className={cn(own && bucket !== own && "opacity-45")}
            />
            <span className="text-right tabular-nums">
              {percent(format, years.buckets[bucket])}
            </span>
          </li>
        ))}
      </ul>
    </AnswerPart>
  );
}

function Skills({
  skills,
  most,
  posted,
  format,
}: {
  skills: readonly SkillShare[];
  most: number;
  posted: boolean;
  format: Format;
}) {
  return (
    <ul className={cn(ANSWER_LIST, "[--track:transparent]")}>
      {skills.map((skill) => (
        <li
          key={skill.name}
          className="grid grid-cols-[minmax(0,1fr)_minmax(80px,38%)_3.5ch] items-center gap-x-3.5"
        >
          <span className="flex min-w-0 items-start gap-2.5 font-medium">
            {posted ? (
              <span className="mt-0.5">
                <Mark kind={skill.named ? "good" : "none"} />
              </span>
            ) : null}
            {skill.name}
          </span>
          <Bars on={skill.share} of={most} />
          <span className="text-right tabular-nums">{percent(format, skill.share)}</span>
        </li>
      ))}
    </ul>
  );
}

const EXAMPLE_SKILLS = 2;

export function PostCheckResult({
  compared: { check, asked, posted },
  example = false,
  stale,
  words,
  days,
  format,
}: {
  compared: Compared;
  example?: boolean;
  stale?: ReactNode;
  words: PostCheckerWords;
  days: number;
  format: Format;
}) {
  const t = words.tool.result;
  const kind = fmt(t.kind, {
    family: words.families[check.family],
    level: words.levels[check.level],
  });
  const missing = check.skills.filter((skill) => !skill.named);
  const named = check.skills.filter((skill) => skill.named);
  const most = Math.max(11, ...check.skills.map((skill) => skill.share));
  const groups = posted
    ? [
        { title: t.skills.missing, skills: missing },
        { title: t.skills.named, skills: named },
      ].filter((group) => group.skills.length)
    : [{ title: t.skills.title, skills: check.skills }];
  return (
    <>
      <div className="grid items-center *:[grid-area:1/1]">
        <div className={cn("flex flex-col gap-1", stale && "invisible")}>
          <p className="text-[16px]/6 font-semibold text-ink">{kind}</p>
          {check.similar === null ? (
            <p className="text-[15px]/6 text-pretty text-ink">
              {fmt(t.notEnough, { min: format.number(POST_CHECK_LIMITS.minSimilar) })}
            </p>
          ) : (
            <Count
              count={check.similar}
              text={format.plural(t.similar, check.similar, { days: format.number(days) })}
              format={format}
            />
          )}
        </div>
        {stale ? (
          <p role="status" className="text-[15px]/6 text-pretty text-muted">
            {stale}
          </p>
        ) : null}
      </div>
      {check.similar === null ? null : (
        <>
          {check.years ? (
            <Years
              years={check.years}
              asked={asked}
              posted={posted}
              example={example}
              t={t.years}
              format={format}
            />
          ) : null}
          {check.skills.length ? (
            <>
              {groups.map((group) => (
                <AnswerPart key={group.title} title={group.title}>
                  {posted && missing.length === 0 ? (
                    <p className="text-[15px]/6 text-ink">{t.skills.allNamed}</p>
                  ) : null}
                  <Skills
                    skills={example ? group.skills.slice(0, EXAMPLE_SKILLS) : group.skills}
                    most={most}
                    posted={posted}
                    format={format}
                  />
                </AnswerPart>
              ))}
              {example ? null : <p className={cn(ANSWER_NOTE, "-mt-2")}>{t.skills.note}</p>}
            </>
          ) : (
            <AnswerPart title={t.skills.title}>
              <p className="text-[15px]/6 text-ink">{t.skills.none}</p>
            </AnswerPart>
          )}
        </>
      )}
    </>
  );
}
