/** @jsxImportSource @/lean */
import { fmt } from "@/i18n/fmt";
import { picture } from "@/lib/assets/pictures";
import type { Format } from "@/i18n/intl";
import type { Localize } from "@/i18n/pages";
import { SEO_PATHS } from "@/content/paths";
import type { Child, Html } from "../jsx-runtime";
import type { RelatedLink } from "@/content/pages";
import type { JobWords } from "./job-rows";

export type Stat = { label: string; value: string };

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

export function Numbers({ label, stats }: { label: string; stats: readonly Stat[] }): Html {
  return (
    <dl aria-label={label} class="nu">
      {stats.map((stat) => (
        <div>
          <dt>{stat.label}</dt>
          <dd>{stat.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Card({
  id,
  title,
  paint,
  children,
}: {
  id: string;
  title: string;
  paint: "blue" | "coral" | "iris" | "pink" | "sky";
  children?: Child;
}): Html {
  return (
    <section aria-labelledby={id} class="sg" data-paint={paint}>
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  );
}

export function Bars({
  rows,
}: {
  rows: readonly { label: string; meta: string; n: number }[];
}): Html {
  const most = Math.max(1, ...rows.map(({ n }) => n));
  return (
    <ul role="list" class="br">
      {rows.map(({ label, meta, n }) => (
        <li style={`--n:${Math.round((n / most) * 100)}%`}>
          {label}
          <span>{meta}</span>
        </li>
      ))}
    </ul>
  );
}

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

const RELATED_PAGES = {
  startupJobs: { path: SEO_PATHS.startupJobs, drawing: "/board/startups.avif" },
  companies: { path: SEO_PATHS.companies, drawing: "/board/tools/who-is-hiring.avif" },
  ats: { path: SEO_PATHS.ats, drawing: "/board/tools/resume-checker.avif" },
  jobMatch: { path: SEO_PATHS.jobMatch, drawing: "/board/tools/job-match.avif" },
} as const;

export function jobRelated(
  t: JobWords,
  href: Localize,
  keys: readonly (keyof typeof RELATED_PAGES)[],
): (RelatedLink & { image: string })[] {
  return keys.map((key) => ({
    href: href(RELATED_PAGES[key].path),
    title: t.related[key].title,
    text: t.related[key].text,
    image: picture(RELATED_PAGES[key].drawing),
  }));
}

export function NextPages({
  title,
  links,
}: {
  title: string;
  links: ReturnType<typeof jobRelated>;
}): Html {
  return (
    <section aria-labelledby="related-title" class="sg np" data-paint="iris">
      <h2 id="related-title">{title}</h2>
      <ul role="list">
        {links.map((link) => (
          <li>
            <a href={link.href}>
              <img src={link.image} alt="" width={48} height={55} loading="lazy" />
              <span>
                <b>{link.title}</b>
                {link.text}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export const shareText = (t: JobWords, format: Format, part: number, whole: number) =>
  fmt(t.stats.share, {
    percent: format.number(whole > 0 ? Math.round((part / whole) * 100) : 0),
  });
