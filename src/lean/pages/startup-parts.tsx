/** @jsxImportSource @/lean */
// The startup jobs pages' own parts (startup-jobs.tsx), in the job board's look: the title beside its drawing, the round
// links under it, the white list of jobs with each company's logo, and the cards beside and under the list. Plain HTML:
// the output depends only on the arguments, so the same data prints the same bytes.
import { picture } from "@/lib/assets/pictures";
import { logoLetter } from "@/features/board/components/ui/logo-letter";
import type { Format } from "@/i18n/intl";
import { fmt } from "@/i18n/fmt";
import type { Localize } from "@/i18n/pages";
import { logoOf } from "@/features/companies/lib/facts/logos";
import { linkRequired } from "@/features/jobs/lib/match/paywall";
import {
  companySlug,
  type ListedJob,
  type StartupSlice,
} from "@/features/jobs/lib/companies/public-pages";
import { SOURCE_INFO } from "@/features/jobs/lib/read/sources";
import { companyPath, companyViewPath } from "@/content/paths";
import type { Child, Html } from "../jsx-runtime";
import { NEW_TAB_NOTE, type JobWords } from "./job-rows";

const DAY: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", timeZone: "UTC" };

// A company's logo, else its first letter.
function Mark({ company, slug }: { company: string; slug: string }): Html {
  const logo = logoOf(slug);
  return logo ? (
    <img class="lo" src={logo} alt="" width={40} height={40} loading="lazy" decoding="async" />
  ) : (
    <i class="lo" aria-hidden="true">
      {logoLetter(company)}
    </i>
  );
}

export function Head({
  title,
  image = picture("/board/startups.avif"),
  children,
}: {
  title: string;
  image?: string;
  children?: Child;
}): Html {
  return (
    <header class="sh">
      <div>
        <h1>{title}</h1>
        {children}
      </div>
      <img src={image} alt="" width={560} height={352} loading="lazy" />
    </header>
  );
}

export type Pill = { label: string; href: string; count: string; on: boolean };

export function Pills({ label, pills }: { label: string; pills: readonly Pill[] }): Html {
  return (
    <nav aria-label={label} class="sn">
      <ul role="list">
        {pills.map((pill) => (
          <li>
            <a href={pill.href} aria-current={pill.on ? "page" : null}>
              {pill.label} <small>{pill.count}</small>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export type FilterField = {
  name: string;
  label: string;
  // What it says with nothing chosen: the field's own name, so the row needs no second line of labels.
  any: string;
  options: readonly { value: string; label: string }[];
  // Chosen already: the page's own role or workplace.
  value?: string;
};

// The board's filters as one row of menus. A plain form: it opens the board with the choices in the address, and the
// board does the search, so the page stays a file with no script.
export function FilterBar({
  label,
  action,
  always,
  fields,
  submit,
}: {
  label: string;
  action: string;
  always: Record<string, string>;
  fields: readonly FilterField[];
  submit: string;
}): Html {
  return (
    <form class="sf" action={action} role="search" aria-label={label}>
      {Object.entries(always).map(([name, value]) => (
        <input type="hidden" name={name} value={value} />
      ))}
      {fields.map((field) => (
        <select name={field.name} aria-label={field.label}>
          <option value="">{field.any}</option>
          {field.options.map(({ value, label }) => (
            <option value={value} selected={value === field.value}>
              {label}
            </option>
          ))}
        </select>
      ))}
      <button>{submit}</button>
    </form>
  );
}

// "San Carlos, CA · Hayward, CA" as "San Carlos, CA +1", with remote or hybrid said once, beside it.
function wherePlain(job: Pick<ListedJob, "location" | "remote">): {
  place: string;
  more: number;
  way: "remote" | "hybrid" | null;
} {
  const parts = [...new Set(job.location.split(" · ").map((part) => part.trim()))].filter(Boolean);
  const places = parts.filter((part) => !/^(remote|hybrid)$/i.test(part));
  const place = places[0] ?? "";
  const way =
    job.remote && !/\bremote\b/i.test(place)
      ? "remote"
      : !job.remote && parts.some((part) => /^hybrid$/i.test(part))
        ? "hybrid"
        : null;
  return { place, more: Math.max(0, places.length - 1), way };
}

// One job: its title opens it on the board, where its description and its apply link are (src/features/jobs/lib/match/paywall.ts).
// A source whose terms ask for it (Remote OK) keeps a link to its own post, and its name.
function Row({
  job,
  t,
  format,
  href,
  boardHref,
}: {
  job: ListedJob;
  t: JobWords;
  format: Format;
  href: Localize;
  boardHref: (params: Record<string, string>) => string;
}): Html {
  const { place, more, way } = wherePlain(job);
  const slug = job.companySlug || companySlug(job.company);
  const posted = new Date(job.postedAt).toISOString().slice(0, 10);
  return (
    <li>
      <Mark company={job.company} slug={slug} />
      <h3>
        {linkRequired(job.source) ? (
          <a href={job.url} target="_blank" rel="noopener" aria-describedby={NEW_TAB_NOTE}>
            {job.title}
          </a>
        ) : (
          <a href={boardHref({ job: job.id })} rel="nofollow">
            {job.title}
          </a>
        )}
      </h3>
      <p>
        {job.companySlug ? (
          <a href={href(companyPath(job.companySlug))}>{job.company}</a>
        ) : (
          <b>{job.company}</b>
        )}
        {place ? (
          <span title={more > 0 ? job.location : null}>
            {place}
            {more > 0 ? ` +${more}` : ""}
          </span>
        ) : null}
        {way ? <span>{way === "remote" ? t.card.remote : t.stats.hybrid}</span> : null}
        {linkRequired(job.source) ? (
          <span>{fmt(t.card.via, { source: SOURCE_INFO[job.source].name })}</span>
        ) : null}
        {job.yc ? <em>{fmt(t.card.yc, { batch: job.yc })}</em> : null}
      </p>
      <time datetime={posted}>{format.date(job.postedAt, DAY)}</time>
    </li>
  );
}

export function JobCard({
  title,
  jobs,
  more,
  ...row
}: {
  title: string;
  jobs: readonly ListedJob[];
  // The way to the rest of them on the board.
  more: { href: string; label: string };
  t: JobWords;
  format: Format;
  href: Localize;
  boardHref: (params: Record<string, string>) => string;
}): Html {
  return (
    <section aria-labelledby="newest-title" class="sl">
      <h2 id="newest-title">{title}</h2>
      <ul role="list">
        {jobs.map((job) => (
          <Row job={job} {...row} />
        ))}
      </ul>
      <p>
        <a href={more.href} rel="nofollow">
          {more.label}
        </a>
      </p>
    </section>
  );
}

// The startups with the most open jobs, beside the list.
export function TopCompanies({
  title,
  companies,
  t,
  format,
  href,
  all,
}: {
  title: string;
  companies: StartupSlice["companies"];
  t: JobWords;
  format: Format;
  href: Localize;
  all: { href: string; label: string };
}): Html {
  return (
    <section aria-labelledby="companies-title" class="sa">
      <h2 id="companies-title">{title}</h2>
      <ul role="list">
        {companies.map((company) => (
          <li>
            <a href={href((company.view ? companyViewPath : companyPath)(company.slug))}>
              <Mark company={company.name} slug={company.slug} />
              <span>
                {company.name}
                {company.yc ? <em>{fmt(t.card.yc, { batch: company.yc })}</em> : null}
              </span>
              <small>{format.number(company.n)}</small>
            </a>
          </li>
        ))}
      </ul>
      <p>
        <a href={all.href}>{all.label}</a>
      </p>
    </section>
  );
}

export function Glance({
  title,
  rows,
}: {
  title: string;
  rows: readonly { label: string; value: string }[];
}): Html {
  return (
    <section aria-labelledby="glance-title" class="sa">
      <h2 id="glance-title">{title}</h2>
      <dl>
        {rows.map((row) => (
          <div>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export type Choice = { label: string; count: string; href?: string | null };

// A card of links with their counts, under a soft band; `wide` takes the whole row.
export function Group({
  id,
  title,
  paint,
  wide = false,
  choices,
}: {
  id: string;
  title: string;
  paint: "blue" | "coral" | "iris" | "sky";
  wide?: boolean;
  choices: readonly Choice[];
}): Html {
  return (
    <section aria-labelledby={id} class={wide ? "sg w" : "sg"} data-paint={paint}>
      <h2 id={id}>{title}</h2>
      <ul role="list">
        {choices.map(({ label, count, href }) => (
          <li>
            {href ? (
              <a href={href}>
                <span>{label}</span>
                <small>{count}</small>
              </a>
            ) : (
              <div>
                <span>{label}</span>
                <small>{count}</small>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

// The resume checks, on a soft panel.
export function ResumeCard({
  title,
  text,
  match,
  check,
}: {
  title: string;
  text: string;
  match: { href: string; label: string };
  check: { href: string; label: string };
}): Html {
  return (
    <section aria-labelledby="check-cta-title" class="sc">
      <div>
        <h2 id="check-cta-title">{title}</h2>
        <p>{text}</p>
        <div>
          <a class="b p l" href={match.href}>
            {match.label}
          </a>
          <a class="b g l" href={check.href}>
            {check.label}
          </a>
        </div>
      </div>
      <img
        src={picture("/board/tools/job-match.avif")}
        alt=""
        width={120}
        height={138}
        loading="lazy"
      />
    </section>
  );
}
