import { Alert } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import type en from "@/data/texts/en/job-post-checker.json";
import {
  POST_CHECK_LIMITS,
  type JobPostCheckResponse,
  type SkillShare,
  type YearsComparison,
} from "@/features/jobs/lib/facts/post-check-types";

export type PostCheckerWords = Pick<typeof en, "tool" | "families" | "levels">;
type ResultWords = PostCheckerWords["tool"]["result"];

const BUCKETS = ["upToOne", "two", "threeToFour", "fivePlus"] as const;

const percent = (format: Format, share: number) => format.number(share / 100, { style: "percent" });

function YearsCard({
  years,
  asked,
  t,
  format,
}: {
  years: YearsComparison;
  asked: number | null;
  t: ResultWords["years"];
  format: Format;
}) {
  return (
    <Card className="shadow-(--sh-1) ring-1 ring-(--line)">
      <CardHeader>
        <CardTitle className="font-semibold tracking-[-0.015em]">{t.title}</CardTitle>
        <CardDescription className="text-base/7 text-ink">
          {asked === null ? t.none : format.plural(t.asked, asked)}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {asked !== null && years.atLeastAsked !== null ? (
          <p className="text-sm/6 text-ink">
            {fmt(t.atLeast, { share: percent(format, years.atLeastAsked) })}
          </p>
        ) : null}
        <div className="flex flex-col gap-3">
          {BUCKETS.map((bucket) => (
            <Progress
              key={bucket}
              label={t.buckets[bucket]}
              value={years.buckets[bucket]}
              valueText={percent(format, years.buckets[bucket])}
              size="sm"
            />
          ))}
        </div>
        <p className="text-sm/6 text-muted">
          {fmt(t.naming, { share: percent(format, years.naming) })}{" "}
          {years.median === null ? t.noMedian : format.plural(t.median, years.median)}
        </p>
      </CardContent>
    </Card>
  );
}

function SkillList({
  skills,
  title,
  t,
  format,
}: {
  skills: SkillShare[];
  title: string;
  t: ResultWords["skills"];
  format: Format;
}) {
  if (skills.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-sm font-medium text-ink">{title}</h4>
      <ul className="flex flex-wrap gap-2">
        {skills.map((skill) => (
          <li
            key={skill.name}
            className="flex items-baseline gap-1.5 rounded-full bg-surface-muted px-3 py-1 text-sm"
          >
            <span className="sr-only">
              {fmt(t.share, { name: skill.name, share: percent(format, skill.share) })}
            </span>
            <span aria-hidden className="text-ink">
              {skill.name}
            </span>
            <span aria-hidden className="text-muted tabular-nums">
              {percent(format, skill.share)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SkillsCard({
  skills,
  t,
  format,
}: {
  skills: SkillShare[];
  t: ResultWords["skills"];
  format: Format;
}) {
  const missing = skills.filter((skill) => !skill.named);
  const named = skills.filter((skill) => skill.named);
  return (
    <Card className="shadow-(--sh-1) ring-1 ring-(--line)">
      <CardHeader>
        <CardTitle className="font-semibold tracking-[-0.015em]">{t.title}</CardTitle>
        <CardDescription>{skills.length > 0 ? t.intro : t.none}</CardDescription>
      </CardHeader>
      {skills.length > 0 ? (
        <CardContent className="flex flex-col gap-4">
          <SkillList skills={missing} title={t.missing} t={t} format={format} />
          {missing.length === 0 ? <p className="text-sm/6 text-ink">{t.allNamed}</p> : null}
          <SkillList skills={named} title={t.named} t={t} format={format} />
        </CardContent>
      ) : null}
    </Card>
  );
}

export function PostCheckResult({
  response,
  words,
  days,
  format,
}: {
  response: JobPostCheckResponse;
  words: PostCheckerWords;
  days: number;
  format: Format;
}) {
  const { tool: t } = words;
  const { check, read } = response;
  if (!check) {
    return (
      <Alert variant="info" title={t.noFamily.title}>
        {t.noFamily.body}
      </Alert>
    );
  }
  if (check.similar === null) {
    return (
      <Alert variant="info" title={t.notEnough.title}>
        {fmt(t.notEnough.body, { min: format.number(POST_CHECK_LIMITS.minSimilar) })}
      </Alert>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline gap-x-8 gap-y-2 text-sm">
        <dl className="flex flex-wrap gap-x-8 gap-y-2">
          <div className="flex gap-2">
            <dt className="text-muted">{t.result.family}</dt>
            <dd className="font-medium text-ink">{words.families[check.family]}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="text-muted">{t.result.level}</dt>
            <dd className="font-medium text-ink">{words.levels[check.level]}</dd>
          </div>
        </dl>
        <p className="font-medium text-ink">{format.plural(t.result.similar, check.similar)}</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {check.years ? (
          <YearsCard years={check.years} asked={read.asked} t={t.result.years} format={format} />
        ) : null}
        <SkillsCard skills={check.skills} t={t.result.skills} format={format} />
      </div>
      <p className="text-sm text-subtle">{fmt(t.result.source, { days: format.number(days) })}</p>
    </div>
  );
}
