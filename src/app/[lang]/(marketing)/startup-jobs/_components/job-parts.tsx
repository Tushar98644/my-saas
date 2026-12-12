import type { ReactNode } from "react";
import { IntentLink } from "@/components/site/intent-link";
import k from "@/components/site-v2/kit.module.css";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import type { Localize } from "@/i18n/pages";
import type { ListedJob } from "@/lib/job-feed/public-pages";
import { SOURCE_INFO } from "@/lib/job-feed/sources";
import { companyPath } from "@/lib/seo-pages/paths";
import { cn } from "@/lib/utils";
import {
  CELLS_BLEED,
  H2_CLASSES,
  LINK_CLASSES,
  TEXT_CLASSES,
} from "../../ats/_components/guide-parts";
import r from "./job-parts.module.css";

export type JobWords = Messages["jobPages"];

const DATE: Intl.DateTimeFormatOptions = {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
};

function Dot() {
  return (
    <span aria-hidden="true" className="text-subtle">
      ·
    </span>
  );
}

// One job: its title links the original post (a followed link, as docs/job-sources.md asks), then who, where and when.
function JobRow({
  job,
  t,
  format,
  href,
  linkCompany,
}: {
  job: ListedJob;
  t: JobWords;
  format: Format;
  href: Localize;
  linkCompany: boolean;
}) {
  return (
    <li className={r.row}>
      <div className={r.main}>
        <a href={job.url} target="_blank" rel="noopener" className={r.title}>
          {job.title}
          <span className="sr-only">{` ${t.card.newTab}`}</span>
        </a>
        <p className={r.meta}>
          {linkCompany && job.companySlug ? (
            <IntentLink href={href(companyPath(job.companySlug))} className={LINK_CLASSES}>
              {job.company}
            </IntentLink>
          ) : (
            <span className={r.company}>{job.company}</span>
          )}
          {job.location ? (
            <>
              <Dot />
              <span className={r.place} title={job.location}>
                {job.location}
              </span>
            </>
          ) : null}
          {job.remote && !/\bremote\b/i.test(job.location) ? (
            <>
              <Dot />
              <span>{t.card.remote}</span>
            </>
          ) : null}
          {job.yc && linkCompany ? (
            <span className={cn(k.km, "ml-1")}>{fmt(t.card.yc, { batch: job.yc })}</span>
          ) : null}
        </p>
      </div>
      <p className={r.when}>
        <span>{fmt(t.card.posted, { date: format.date(job.postedAt, DATE) })}</span>
        <Dot />
        <span>{fmt(t.card.via, { source: SOURCE_INFO[job.source].name })}</span>
      </p>
    </li>
  );
}

export function JobList({
  jobs,
  t,
  format,
  href,
  linkCompany = true,
  className,
}: {
  jobs: readonly ListedJob[];
  t: JobWords;
  format: Format;
  href: Localize;
  linkCompany?: boolean;
  className?: string;
}) {
  return (
    <ul role="list" className={cn(k.rows, className)}>
      {jobs.map((job) => (
        <JobRow
          key={job.id}
          job={job}
          t={t}
          format={format}
          href={href}
          linkCompany={linkCompany}
        />
      ))}
    </ul>
  );
}

export type Stat = { label: string; value: string };

// A page's numbers in hairline cells: the label in mono caps, the number large.
export function StatCells({ stats, label }: { stats: readonly Stat[]; label: string }) {
  return (
    <dl
      aria-label={label}
      className={cn(k.cells, CELLS_BLEED, "mt-12 grid-cols-2 sm:mt-16 lg:grid-cols-4")}
    >
      {stats.map((stat) => (
        <div key={stat.label} className={cn(k.cp, "py-8 sm:py-10")}>
          <dt className={k.km}>{stat.label}</dt>
          <dd className="text-[28px]/[1.1] font-semibold tracking-[-0.03em] text-ink tabular-nums sm:text-4xl/[1.08]">
            {stat.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function Section({
  id,
  title,
  children,
  className,
  intro,
}: {
  id: string;
  title: string;
  children: ReactNode;
  className?: string;
  intro?: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={cn("mt-20 sm:mt-24", className)}>
      <h2 id={id} className={H2_CLASSES}>
        {title}
      </h2>
      {intro ? <div className={cn(TEXT_CLASSES, "mt-4")}>{intro}</div> : null}
      <div className="mt-8">{children}</div>
    </section>
  );
}

export const countMeta = (t: JobWords, format: Format, n: number) => format.plural(t.card.count, n);

export const shareText = (t: JobWords, format: Format, part: number, whole: number) =>
  fmt(t.stats.share, {
    percent: format.number(whole > 0 ? Math.round((part / whole) * 100) : 0),
  });

export type TallyRow = { key: string | number; label: string; meta: string; href?: string };

// Counts in three columns of hairline rows, each name a link when it has a page.
export function TallyRows({ rows }: { rows: readonly TallyRow[] }) {
  return (
    <ul role="list" className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map((row) => (
        <li
          key={row.key}
          className="flex items-baseline justify-between gap-4 border-b border-border py-3 text-[15px]/6"
        >
          {row.href ? (
            <IntentLink href={row.href} className={LINK_CLASSES}>
              {row.label}
            </IntentLink>
          ) : (
            <span className="text-ink">{row.label}</span>
          )}
          <span className="shrink-0 text-subtle tabular-nums">{row.meta}</span>
        </li>
      ))}
    </ul>
  );
}
