/** @jsxImportSource @/lean */
// The parts the lean job list pages share (startup jobs and their facets, the companies hub, the hiring report)
// that the guide pages' parts (guide-parts.tsx: crumbs, link cards, the check panel, related links) don't have:
// startup-jobs job-parts.tsx as plain HTML, in the company page's column (.co in site.css). Output depends only on
// the arguments, so the same data prints the same bytes.
import { fmt } from "@/i18n/fmt";
import type { Format } from "@/i18n/intl";
import type { Localize } from "@/i18n/pages";
import { SEO_PATHS } from "@/lib/seo-pages/paths";
import { Fragment, type Child, type Html } from "../jsx-runtime";
import type { RelatedLink } from "@/lib/seo-pages/pages";
import type { JobWords } from "./job-rows";

// The centred title (PageIntro): eyebrow, the title (its stressed phrase in the hero's green line), then lines.
export function Intro({
  eyebrow,
  title,
  em,
  children,
}: {
  eyebrow: string;
  title: string;
  em?: Child;
  children?: Child;
}): Html {
  return (
    <header class="ph">
      <p>{eyebrow}</p>
      <h1>
        {em === undefined ? (
          title
        ) : (
          <Fragment>
            {title} <em class="display-em">{em}</em>
          </Fragment>
        )}
      </h1>
      {children ? <div>{children}</div> : null}
    </header>
  );
}

export type Stat = { label: string; value: string };

// A page's numbers in hairline cells (StatCells).
export function Stats({ label, stats }: { label: string; stats: readonly Stat[] }): Html {
  return (
    <dl aria-label={label} class="st">
      {stats.map((stat) => (
        <div>
          <dt>{stat.label}</dt>
          <dd>{stat.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// A titled section (job-parts Section), with an optional intro line under the title.
export function Section({
  id,
  title,
  intro,
  children,
}: {
  id: string;
  title: string;
  intro?: Child;
  children?: Child;
}): Html {
  return (
    <section aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {intro ? <p class="i">{intro}</p> : null}
      {children}
    </section>
  );
}

export type RowLink = { label: Child; meta: string };

// Counts in hairline rows (TallyRows), each name a link when it has a page.
export function Tallies({ rows }: { rows: readonly RowLink[] }): Html {
  return (
    <ul role="list" class="tl">
      {rows.map((row) => (
        <li>
          {row.label}
          <span>{row.meta}</span>
        </li>
      ))}
    </ul>
  );
}

const RELATED_PATHS = {
  startupJobs: SEO_PATHS.startupJobs,
  companies: SEO_PATHS.companies,
  ats: SEO_PATHS.ats,
  jobMatch: SEO_PATHS.jobMatch,
} as const;

// The job pages' related links (startup-jobs/_components/copy.ts jobRelated).
export function jobRelated(
  t: JobWords,
  href: Localize,
  keys: readonly (keyof typeof RELATED_PATHS)[],
): RelatedLink[] {
  return keys.map((key) => ({
    href: href(RELATED_PATHS[key]),
    title: t.related[key].title,
    text: t.related[key].text,
  }));
}

// "N open jobs", and a share of a whole as "N%".
export const countMeta = (t: JobWords, format: Format, n: number) => format.plural(t.card.count, n);

export const shareText = (t: JobWords, format: Format, part: number, whole: number) =>
  fmt(t.stats.share, {
    percent: format.number(whole > 0 ? Math.round((part / whole) * 100) : 0),
  });
