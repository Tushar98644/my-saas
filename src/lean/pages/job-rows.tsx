/** @jsxImportSource @/lean */
// Job rows as plain HTML (what the App Router's JobList printed): the company pages, the startup jobs hub and its
// facet pages (docs/page-weight/REPORT.md, wave 7). Each title (linked to the original post only where the paywall
// lets everyone have it, Title below), then where, and when and from which board. Output depends
// only on the rows, so an unchanged row list prints the same bytes (no "N days ago", no reordering).
import { ROUTES } from "@/components/site/routes";
import { PRO_FROM_USD } from "@/config/plans";
import { fmt } from "@/i18n/fmt";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import type { Localize } from "@/i18n/pages";
import { linkRequired } from "@/lib/job-feed/paywall";
import type { ListedJob } from "@/lib/job-feed/public-pages";
import { SOURCE_INFO } from "@/lib/job-feed/sources";
import { companyPath } from "@/lib/seo-pages/paths";
import { Fragment, type Html } from "../jsx-runtime";

export type JobWords = Messages["jobPages"];

// The id of the one hidden "(opens the original post in a new tab)" note every new-tab link points at
// (aria-describedby), in place of a hidden copy inside each link.
const NEW_TAB_NOTE = "nt";

const DATE: Intl.DateTimeFormatOptions = {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
};

// The paywall (src/lib/job-feed/paywall.ts): these pages are one cached copy for everyone, so a title links its post
// only where the source's terms ask for that link; the rest print the title with the job's id (data-j), and a.ts
// asks /api/jobs/links for a signed-in Pro member's links.
function Title({ job }: { job: ListedJob }): Html {
  return linkRequired(job.source) ? (
    <a href={job.url} target="_blank" rel="noopener" aria-describedby={NEW_TAB_NOTE}>
      {job.title}
    </a>
  ) : (
    <span data-j={job.id}>{job.title}</span>
  );
}

// "Searching is free. Pro members get every apply link…", with the way to the pricing page; a.ts takes it away
// once a Pro member's links are in.
export function UnlockLine({
  t,
  format,
  href,
}: {
  t: JobWords;
  format: Format;
  href: Localize;
}): Html {
  const price = format.currency(PRO_FROM_USD, "USD", { trailingZeroDisplay: "stripIfInteger" });
  return (
    <p class="jp">
      <span>{t.card.unlockNote}</span>
      <a class="b p" href={href(ROUTES.pricing)}>
        {fmt(t.card.unlock, { price })}
      </a>
    </p>
  );
}

// The note itself: print it once on a page with new-tab links.
export function NewTabNote({ t }: { t: JobWords }): Html {
  return (
    <p id={NEW_TAB_NOTE} hidden>
      {t.card.newTab}
    </p>
  );
}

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
}): Html {
  if (linkCompany) return listRow({ job, t, format, href });
  // Where, and remote when the place doesn't say so, as one line (a company's own page).
  const meta: string[] = [];
  if (job.location) meta.push(job.location);
  if (job.remote && !/\bremote\b/i.test(job.location)) meta.push(t.card.remote);
  return (
    <li>
      <Title job={job} />
      {meta.length > 0 ? <p>{meta.join(" · ")}</p> : null}
      <p>
        {fmt(t.card.posted, { date: format.date(job.postedAt, DATE) })} ·{" "}
        {fmt(t.card.via, { source: SOURCE_INFO[job.source].name })}
      </p>
    </li>
  );
}

// A row on a list of many companies (the startup job pages), as the React JobRow drew it: who (linked when it
// has a page), where (cut with an ellipsis, wrapping under the company when both don't fit), remote and the YC
// batch as wrapping items with dots between; then when and from which board.
function listRow({
  job,
  t,
  format,
  href,
}: {
  job: ListedJob;
  t: JobWords;
  format: Format;
  href: Localize;
}): Html {
  const dot = <span aria-hidden="true">·</span>;
  return (
    <li>
      <Title job={job} />
      <p class="jm">
        {job.companySlug ? (
          <a href={href(companyPath(job.companySlug))}>{job.company}</a>
        ) : (
          <span class="c">{job.company}</span>
        )}
        {job.location ? (
          <Fragment>
            {dot}
            <span title={job.location}>{job.location}</span>
          </Fragment>
        ) : null}
        {job.remote && !/\bremote\b/i.test(job.location) ? (
          <Fragment>
            {dot}
            <span>{t.card.remote}</span>
          </Fragment>
        ) : null}
        {job.yc ? <b>{fmt(t.card.yc, { batch: job.yc })}</b> : null}
      </p>
      <p class="jw">
        <span>{fmt(t.card.posted, { date: format.date(job.postedAt, DATE) })}</span>
        {dot}
        <span>{fmt(t.card.via, { source: SOURCE_INFO[job.source].name })}</span>
      </p>
    </li>
  );
}

// The rows in the order given. linkCompany names and links each row's company (lists of many companies); a
// company's own page leaves it out.
export function JobRows({
  jobs,
  t,
  format,
  href,
  linkCompany = true,
  unlock = true,
}: {
  jobs: readonly ListedJob[];
  t: JobWords;
  format: Format;
  href: Localize;
  linkCompany?: boolean;
  // The unlock line under the rows, when any row's link is held back; a second list of the same page leaves it out.
  unlock?: boolean;
}): Html {
  return (
    <Fragment>
      <ul role="list" class="jb">
        {jobs.map((job) => (
          <JobRow job={job} t={t} format={format} href={href} linkCompany={linkCompany} />
        ))}
      </ul>
      {unlock && jobs.some((job) => !linkRequired(job.source)) ? (
        <UnlockLine t={t} format={format} href={href} />
      ) : null}
    </Fragment>
  );
}
