/** @jsxImportSource @/lean */
// Job rows as plain HTML (the App Router's JobList in startup-jobs/_components/job-parts.tsx): the company pages
// use it now, the startup-jobs pages can later (docs/page-weight/REPORT.md, wave 7). Each title links the original
// post (a followed link, as docs/job-sources.md asks), then where, and when and from which board. Output depends
// only on the rows, so an unchanged row list prints the same bytes (no "N days ago", no reordering).
import { fmt } from "@/i18n/fmt";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import type { Localize } from "@/i18n/pages";
import type { ListedJob } from "@/lib/job-feed/public-pages";
import { SOURCE_INFO } from "@/lib/job-feed/sources";
import { companyPath } from "@/lib/seo-pages/paths";
import { Fragment, type Html } from "../jsx-runtime";

export type JobWords = Messages["jobPages"];

// The id of the one hidden "(opens the original post in a new tab)" note every new-tab link points at
// (aria-describedby), in place of a hidden copy inside each link.
export const NEW_TAB_NOTE = "nt";

const DATE: Intl.DateTimeFormatOptions = {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
};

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
  // Who (on lists of many companies), where, remote when the place doesn't say so, and the YC batch.
  const meta: (Html | string)[] = [];
  if (linkCompany && job.companySlug)
    meta.push(<a href={href(companyPath(job.companySlug))}>{job.company}</a>);
  if (job.location) meta.push(job.location);
  if (job.remote && !/\bremote\b/i.test(job.location)) meta.push(t.card.remote);
  const yc = job.yc && linkCompany ? <b>{fmt(t.card.yc, { batch: job.yc })}</b> : null;
  return (
    <li>
      <a href={job.url} target="_blank" rel="noopener" aria-describedby={NEW_TAB_NOTE}>
        {job.title}
      </a>
      {meta.length > 0 || yc ? (
        <p>
          {meta.map((part, index) => (
            <Fragment>
              {index > 0 ? " · " : null}
              {part}
            </Fragment>
          ))}
          {yc}
        </p>
      ) : null}
      <p>
        {fmt(t.card.posted, { date: format.date(job.postedAt, DATE) })} ·{" "}
        {fmt(t.card.via, { source: SOURCE_INFO[job.source].name })}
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
}: {
  jobs: readonly ListedJob[];
  t: JobWords;
  format: Format;
  href: Localize;
  linkCompany?: boolean;
}): Html {
  return (
    <ul role="list" class="jb">
      {jobs.map((job) => (
        <JobRow job={job} t={t} format={format} href={href} linkCompany={linkCompany} />
      ))}
    </ul>
  );
}
