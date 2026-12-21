/** @jsxImportSource @/lean */
// A company page's job rows as plain HTML (what the App Router's JobList printed; docs/page-weight/REPORT.md, wave 7).
// Each title (linked to the original post only where the paywall lets everyone have it, Title below), then where, and
// when. The source is named only where its terms ask for it. Output depends only on the rows, so an unchanged row list
// prints the same bytes (no "N days ago", no reordering). The startup jobs pages draw their own rows
// (startup-parts.tsx).
import { ROUTES } from "@/components/site/routes";
import { PRO_FROM_USD } from "@/config/plans";
import { fmt } from "@/i18n/fmt";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import type { Localize } from "@/i18n/pages";
import { linkRequired } from "@/features/jobs/lib/feed/paywall";
import type { ListedJob } from "@/features/jobs/lib/feed/public-pages";
import { SOURCE_INFO } from "@/features/jobs/lib/feed/sources";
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

// The paywall (src/features/jobs/lib/feed/paywall.ts): these pages are one cached copy for everyone, so a title links its post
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

function JobRow({ job, t, format }: { job: ListedJob; t: JobWords; format: Format }): Html {
  // Where, and remote when the place doesn't say so, as one line.
  const meta: string[] = [];
  if (job.location) meta.push(job.location);
  if (job.remote && !/\bremote\b/i.test(job.location)) meta.push(t.card.remote);
  return (
    <li>
      <Title job={job} />
      {meta.length > 0 ? <p>{meta.join(" · ")}</p> : null}
      <p>
        {fmt(t.card.posted, { date: format.date(job.postedAt, DATE) })}
        {linkRequired(job.source)
          ? ` · ${fmt(t.card.via, { source: SOURCE_INFO[job.source].name })}`
          : null}
      </p>
    </li>
  );
}

// The rows in the order given.
export function JobRows({
  jobs,
  t,
  format,
  href,
  unlock = true,
}: {
  jobs: readonly ListedJob[];
  t: JobWords;
  format: Format;
  href: Localize;
  // The unlock line under the rows, when any row's link is held back; a second list of the same page leaves it out.
  unlock?: boolean;
}): Html {
  return (
    <Fragment>
      <ul role="list" class="jb">
        {jobs.map((job) => (
          <JobRow job={job} t={t} format={format} />
        ))}
      </ul>
      {unlock && jobs.some((job) => !linkRequired(job.source)) ? (
        <UnlockLine t={t} format={format} href={href} />
      ) : null}
    </Fragment>
  );
}
