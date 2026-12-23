"use client";

// Under an open job: what we know about its company, with a link to all its jobs.
import { useQuery } from "@tanstack/react-query";
import { useAppQueryClient } from "@/lib/queries/client";
import { fmt } from "@/i18n/fmt";
import { companyQuery } from "../data/queries";
import { useSettledValue } from "../search/use-settled";
import { BOARD_PATHS, useBoardHref } from "../ui/links";
import { Logo } from "../ui/logo";
import type { BoardJob } from "../data/types";
import { useBoardWords } from "../ui/words";

// A quick look through the list asks for nothing.
const SETTLE_MS = 450;

export function JobCompany({ job }: { job: BoardJob }) {
  const linkTo = useBoardHref();
  const { t: words, n } = useBoardWords();
  const t = words.panel;
  const slug = job.companySlug;
  const settled = useSettledValue(slug, SETTLE_MS, undefined);
  // The job reads fine without it, so a failure shows nothing.
  const { data: company } = useQuery(
    { ...companyQuery(slug ?? ""), enabled: !!slug && settled === slug },
    useAppQueryClient(),
  );
  if (!slug || !company) return null;
  const { about } = company;
  const facts = [
    about?.industry ? [t.industry, about.industry] : null,
    about?.founded ? [t.founded, String(about.founded)] : null,
    about?.hq ? [t.office, about.hq] : null,
    [t.openJobs, n(company.jobs)],
    company.newThisWeek ? [t.newWeek, n(company.newThisWeek)] : null,
  ].filter((fact): fact is [string, string] => !!fact);
  return (
    <section
      className="grid gap-2.5 border-t border-rule pt-4.5 [&_h3]:m-0 [&_h3]:text-[15.5px] [&_h3]:font-semibold [&>p]:m-0 [&>p]:text-[14.5px] [&>p]:leading-[1.6] [&>p]:text-[#333]"
      aria-label={fmt(t.aboutCompany, { company: job.company })}
    >
      <h3>{fmt(t.aboutCompany, { company: job.company })}</h3>
      {about?.summary ? <p>{about.summary}</p> : null}
      <dl className="grid grid-cols-3 gap-x-4.5 gap-y-3 max-sm:grid-cols-2">
        {facts.map(([name, value]) => (
          <div key={name}>
            <dt className="text-[12.5px] text-[#616161]">{name}</dt>
            <dd className="mt-px text-[14.5px] font-medium wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      <a
        className="flex min-h-11 items-center gap-2.5 text-[14.5px] font-medium text-pen-600 hover:underline hover:underline-offset-3 [&_.b-logo]:size-7 [&_.b-logo]:rounded-lg [&_.b-logo]:text-[13px]"
        href={linkTo(`${BOARD_PATHS.company}/${slug}`)}
      >
        <Logo company={job.company} src={job.logo} />
        {company.jobs === 1
          ? fmt(t.seeCompany, { company: job.company })
          : fmt(t.seeAll, { count: n(company.jobs), company: job.company })}
      </a>
    </section>
  );
}
