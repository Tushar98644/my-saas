import { ANSWER_NOTE, AnswerPart } from "@/features/tools/components/shared/workbench";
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

// A comparison and what it was made from: the years the post asks for, and whether there was a post or only a title.
export type Compared = { check: PostCheck; asked: number | null; posted: boolean };

const BUCKETS = ["upToOne", "two", "threeToFour", "fivePlus"] as const;
const bucketOf = (years: number) =>
  years < 2 ? "upToOne" : years < 3 ? "two" : years < 5 ? "threeToFour" : "fivePlus";

const percent = (format: Format, share: number) => format.number(share / 100, { style: "percent" });

// What similar posts ask for, with this post's own row in ink.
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
  return (
    <AnswerPart
      title={t.title}
      note={`${fmt(t.naming, { share: percent(format, years.naming) })} ${
        years.median === null ? t.noMedian : format.plural(t.median, years.median)
      }`}
    >
      {posted ? (
        <p className="text-[15px]/6 text-pretty text-ink">
          {asked === null ? t.none : format.plural(t.asked, asked)}{" "}
          {years.atLeastAsked === null
            ? null
            : fmt(t.atLeast, { share: percent(format, years.atLeastAsked) })}
        </p>
      ) : null}
      <ul className="grid grid-cols-[auto_minmax(15%,1fr)_auto] gap-x-3 gap-y-1.5 text-[15px]/6">
        {BUCKETS.map((bucket) => (
          <li
            key={bucket}
            className={cn(
              "col-span-3 grid grid-cols-subgrid items-center text-ink",
              bucket === own && "font-semibold",
            )}
          >
            <span>{t.buckets[bucket]}</span>
            <span
              aria-hidden
              className={cn(
                "h-2 rounded-full",
                years.buckets[bucket] > 0 && "min-w-[3px]",
                bucket === own && !example ? "bg-ink" : "bg-subtle/45",
              )}
              style={{ width: `${years.buckets[bucket]}%` }}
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

function Skills({ skills, format }: { skills: SkillShare[]; format: Format }) {
  return (
    <ul className="grid gap-x-8 text-[15px]/6 text-ink *:border-b *:border-border *:first:border-t sm:grid-cols-2 sm:*:nth-2:border-t">
      {skills.map((skill) => (
        <li key={skill.name} className="flex items-start justify-between gap-4 py-2">
          <span className="min-w-0">{skill.name}</span>
          <span className="flex-none tabular-nums">{percent(format, skill.share)}</span>
        </li>
      ))}
    </ul>
  );
}

export function PostCheckResult({
  compared: { check, asked, posted },
  example,
  words,
  days,
  format,
}: {
  compared: Compared;
  example: boolean;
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
  // With only a title there is no post to hold them against.
  const groups = posted
    ? [
        { title: t.skills.missing, skills: missing },
        { title: t.skills.named, skills: named },
      ].filter((group) => group.skills.length)
    : [{ title: t.skills.title, skills: check.skills }];
  return (
    <>
      <p className="flex flex-wrap justify-between gap-x-4 text-[15px]/6">
        <span className="font-semibold text-ink">{kind}</span>
        {check.similar === null ? null : (
          <span className="text-muted tabular-nums">
            {format.plural(t.similar, check.similar, { days: format.number(days) })}
          </span>
        )}
      </p>
      {check.similar === null ? (
        <p className="text-[15px]/6 text-pretty text-ink">
          {fmt(t.notEnough, { min: format.number(POST_CHECK_LIMITS.minSimilar) })}
        </p>
      ) : (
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
                  <Skills skills={group.skills} format={format} />
                </AnswerPart>
              ))}
              <p className={cn(ANSWER_NOTE, "-mt-2")}>{t.skills.note}</p>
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
