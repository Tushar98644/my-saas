/** @jsxImportSource @/lean */
import { ROUTES } from "@/components/site/routes";
import { DEFAULT_INTERVAL } from "@/config/plans";
import { picture } from "@/lib/assets/pictures";
import { shortDay } from "@/features/board/components/ui/format";
import { logoLetter } from "@/features/board/components/ui/logo-letter";
import type { Format } from "@/i18n/intl";
import { fmt } from "@/i18n/fmt";
import type { Localize } from "@/i18n/pages";
import { logoOf } from "@/features/companies/lib/facts/logos";
import { linkRequired } from "@/features/jobs/lib/match/paywall";
import type { ListedJob, StartupSlice } from "@/features/jobs/lib/companies/public-pages";
import { companySlug } from "@/features/jobs/lib/companies/public-slugs";
import { SOURCE_INFO } from "@/features/jobs/lib/read/sources";
import { companyPath, companyViewPath, SEO_PATHS } from "@/content/paths";
import type { Child, Html } from "../jsx-runtime";
import type { GuideContext } from "./guide-parts";
import { NEW_TAB_NOTE, UnlockLine, type JobWords } from "./job-rows";

export function Logo({ logo, company }: { logo: string | null; company: string }): Html {
  return logo ? (
    <img class="lo" src={logo} alt="" width={40} height={40} loading="lazy" decoding="async" />
  ) : (
    <i class="lo" aria-hidden="true">
      {logoLetter(company)}
    </i>
  );
}

export const Mark = ({ company, slug }: { company: string; slug: string }): Html => (
  <Logo logo={logoOf(slug)} company={company} />
);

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
  any: string;
  options: readonly { value: string; label: string }[];
  value?: string;
};

// A plain form: it opens the board with the choices in the address, so the page needs no script.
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

function wherePlain(job: Pick<ListedJob, "location" | "remote">): {
  place: string;
  more: number;
  way: "remote" | "hybrid" | null;
} {
  const parts = [...new Set(job.location.split(" · ").map((part) => part.trim()))].filter(Boolean);
  const places = parts.filter((part) => !/^(remote|hybrid|on-?site)$/i.test(part));
  const place = places[0] ?? "";
  const way =
    job.remote && !/\bremote\b/i.test(place)
      ? "remote"
      : !job.remote && parts.some((part) => /^hybrid$/i.test(part))
        ? "hybrid"
        : null;
  return { place, more: Math.max(0, places.length - 1), way };
}

// A source whose terms ask for it (Remote OK) keeps a link to its own post.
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
      <time datetime={posted}>{shortDay(format, job.postedAt)}</time>
    </li>
  );
}

const FIRST_ROWS = 5;

export function JobTable({
  title,
  rows,
  more,
  pro,
  t,
  format,
}: {
  title: string;
  rows: readonly Html[];
  more: { href: string; label: string };
  pro: string | null;
  t: JobWords;
  format: Format;
}): Html {
  const all = (
    <a href={more.href} rel="nofollow">
      {more.label}
    </a>
  );
  const rest = rows.slice(FIRST_ROWS);
  return (
    <section aria-labelledby="newest-title" class="sl">
      <h2 id="newest-title">{title}</h2>
      {rest.length > 0 ? <p class="al">{all}</p> : null}
      <ul role="list">{rows.slice(0, FIRST_ROWS)}</ul>
      {pro ? <UnlockLine t={t} format={format} href={pro} /> : null}
      {rest.length > 0 ? <ul role="list">{rest}</ul> : null}
      <p>{all}</p>
    </section>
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
  more: { params: Record<string, string>; label: string };
  t: JobWords;
  format: Format;
  href: Localize;
  boardHref: (params: Record<string, string>) => string;
}): Html {
  const held = jobs.some((job) => !linkRequired(job.source));
  return (
    <JobTable
      title={title}
      rows={jobs.map((job) => (
        <Row job={job} {...row} />
      ))}
      more={{ href: row.boardHref(more.params), label: more.label }}
      pro={held ? row.boardHref({ ...more.params, pro: DEFAULT_INTERVAL }) : null}
      t={row.t}
      format={row.format}
    />
  );
}

export type Block = { tall: readonly [wide: number, side: number]; html: Html };
export const companiesTall = (rows: number) =>
  [110 + Math.ceil(rows / 2) * 44, 110 + rows * 44] as const;
export const barsTall = (rows: number, text = 0) =>
  [92 + text + Math.ceil(rows / 2) * 47, 92 + text * 2 + rows * 47] as const;
export const linksTall = (rows: number) => [85 + Math.ceil(rows / 2) * 38, 85 + rows * 38] as const;

const sum = (numbers: readonly number[]) => numbers.reduce((all, n) => all + n, 0);

export function Columns({
  rows,
  list,
  blocks,
}: {
  rows: number;
  list: Html;
  blocks: readonly (Block | false)[];
}): Html {
  const cards = blocks.filter((block) => !!block);
  const listTall = rows > 0 ? 206 + rows * 70 : 230;
  let best = { apart: Infinity, inSide: 0 };
  // Every way to share them out, all in the side column first (a bit for each card).
  for (let inSide = 2 ** cards.length - 1; inSide >= 0; inSide--) {
    const side = cards.map(({ tall }, at) => (inSide & (1 << at) ? tall[1] + 16 : 0));
    const wide = cards.map(({ tall }, at) => (inSide & (1 << at) ? 0 : tall[0] + 16));
    const apart = Math.abs(listTall + sum(wide) - sum(side));
    if (apart < best.apart) best = { apart, inSide };
  }
  const side = cards.filter((_, at) => best.inSide & (1 << at)).map(({ html }) => html);
  const wide = cards.filter((_, at) => !(best.inSide & (1 << at))).map(({ html }) => html);
  return (
    <div class="sw cw">
      {list}
      <aside>{side}</aside>
      {wide.length > 0 ? <div class="cm">{wide}</div> : null}
    </div>
  );
}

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

export type Choice = { label: string; count: string; href?: string | null };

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

export const CheckCard = ({ ctx }: { ctx: GuideContext }): Html => (
  <ResumeCard
    title={ctx.seo.checkCta.title}
    text={ctx.seo.checkCta.text}
    match={{ href: ctx.href(SEO_PATHS.jobMatch), label: ctx.product.common.checkButtons.match }}
    check={{ href: ctx.href(ROUTES.studio), label: ctx.product.common.checkButtons.check }}
  />
);
