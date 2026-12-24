/** @jsxImportSource @/lean */
// Output depends only on the rows (no "N days ago"), so an unchanged list prints the same bytes.
import { DEFAULT_INTERVAL, PRO_FROM_USD } from "@/config/plans";
import { fmt } from "@/i18n/fmt";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { decodePay } from "@/features/jobs/lib/facts/pay";
import { linkRequired } from "@/features/jobs/lib/match/paywall";
import type { ListedJob } from "@/features/jobs/lib/companies/public-pages";
import { SOURCE_INFO } from "@/features/jobs/lib/read/sources";
import { Fragment, type Html } from "../jsx-runtime";

export type JobWords = Messages["jobPages"];
export type FactWords = { level: Messages["board"]["level"]; pay: Messages["jobs"]["cards"] };

export const NEW_TAB_NOTE = "nt";

const DATE: Intl.DateTimeFormatOptions = {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
};

// One cached copy for everyone: a post's own link only where its source asks for it.
function Title({ job, view }: { job: ListedJob; view: string }): Html {
  return linkRequired(job.source) ? (
    <a href={job.url} target="_blank" rel="noopener" aria-describedby={NEW_TAB_NOTE}>
      {job.title}
    </a>
  ) : (
    <a href={`${view}?job=${job.id}`} rel="nofollow" data-j={job.id}>
      {job.title}
    </a>
  );
}

function UnlockLine({ t, format, view }: { t: JobWords; format: Format; view: string }): Html {
  const price = format.currency(PRO_FROM_USD, "USD", { trailingZeroDisplay: "stripIfInteger" });
  return (
    <p class="jp">
      <span>{t.card.unlockNote}</span>
      <a class="b p" href={`${view}?pro=${DEFAULT_INTERVAL}`} rel="nofollow">
        {fmt(t.card.unlock, { price })}
      </a>
    </p>
  );
}

// Print it once on a page with new-tab links.
export function NewTabNote({ t }: { t: JobWords }): Html {
  return (
    <p id={NEW_TAB_NOTE} hidden>
      {t.card.newTab}
    </p>
  );
}

function payOf(text: string | undefined, words: FactWords["pay"], format: Format): string | null {
  const pay = decodePay(text);
  if (!pay) return null;
  const [low, high] = [pay.min, pay.max].map((amount) =>
    format.currency(
      amount,
      pay.currency,
      pay.period === "hour"
        ? { trailingZeroDisplay: "stripIfInteger" }
        : { notation: "compact", maximumSignificantDigits: 3 },
    ),
  );
  const range = low === high ? low : `${low}–${high}`;
  const said = pay.from ? fmt(words.from, { pay: range }) : range;
  const per = {
    year: "{pay}",
    month: words.perMonth,
    week: words.perWeek,
    day: words.perDay,
    hour: words.perHour,
  }[pay.period];
  return fmt(per, { pay: said });
}

const saidIn = (title: string, level: string) =>
  level
    .toLowerCase()
    .split(" ")
    .some((word) => word.length > 3 && title.toLowerCase().includes(word));

function JobRow({
  job,
  t,
  facts,
  format,
  view,
}: {
  job: ListedJob;
  t: JobWords;
  facts: FactWords;
  format: Format;
  view: string;
}): Html {
  const pay = payOf(job.pay, facts.pay, format);
  const level = job.level && facts.level[job.level];
  const meta: string[] = [];
  if (level && !saidIn(job.title, level)) meta.push(level);
  if (job.location) meta.push(job.location);
  if (job.remote && !/\bremote\b/i.test(job.location)) meta.push(t.card.remote);
  return (
    <li>
      <Title job={job} view={view} />
      {pay || meta.length > 0 ? (
        <p>
          {pay ? <b>{pay}</b> : null}
          {pay && meta.length > 0 ? " · " : null}
          {meta.join(" · ")}
        </p>
      ) : null}
      <p>
        {fmt(t.card.posted, { date: format.date(job.postedAt, DATE) })}
        {linkRequired(job.source)
          ? ` · ${fmt(t.card.via, { source: SOURCE_INFO[job.source].name })}`
          : null}
      </p>
    </li>
  );
}

export function JobRows({
  jobs,
  t,
  facts,
  format,
  view,
  unlock = true,
}: {
  jobs: readonly ListedJob[];
  t: JobWords;
  facts: FactWords;
  format: Format;
  view: string;
  unlock?: boolean;
}): Html {
  return (
    <Fragment>
      <ul role="list" class="jb">
        {jobs.map((job) => (
          <JobRow job={job} t={t} facts={facts} format={format} view={view} />
        ))}
      </ul>
      {unlock && jobs.some((job) => !linkRequired(job.source)) ? (
        <UnlockLine t={t} format={format} view={view} />
      ) : null}
    </Fragment>
  );
}
