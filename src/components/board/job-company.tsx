"use client";

// Under an open job: what we know about its company, with a link to all its jobs.
import { useEffect, useState } from "react";
import { fmt } from "@/i18n/fmt";
import s from "./board.module.css";
import { BOARD_PATHS, useBoardHref } from "./links";
import { Logo } from "./logo";
import type { BoardJob, CompanyDetail } from "./types";
import { useBoardWords } from "./words";

const kept = new Map<string, CompanyDetail>();
// A quick look through the list asks for nothing.
const SETTLE_MS = 450;

export function JobCompany({ job }: { job: BoardJob }) {
  const linkTo = useBoardHref();
  const { t: words, n } = useBoardWords();
  const t = words.panel;
  const slug = job.companySlug;
  const [got, setGot] = useState<CompanyDetail | null>(null);
  const company = (slug && kept.get(slug)) || (got?.slug === slug ? got : null);
  useEffect(() => {
    if (!slug || kept.has(slug)) return;
    const stop = new AbortController();
    const wait = window.setTimeout(() => {
      fetch(`/api/board/companies/${encodeURIComponent(slug)}`, { signal: stop.signal })
        .then((res) =>
          res.ok ? (res.json() as Promise<CompanyDetail>) : Promise.reject(res.status),
        )
        .then((detail) => {
          kept.set(slug, detail);
          setGot(detail);
        })
        // The job reads fine without it.
        .catch(() => null);
    }, SETTLE_MS);
    return () => {
      window.clearTimeout(wait);
      stop.abort();
    };
  }, [slug]);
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
    <section className={s.jobCo} aria-label={fmt(t.aboutCompany, { company: job.company })}>
      <h3>{fmt(t.aboutCompany, { company: job.company })}</h3>
      {about?.summary ? <p>{about.summary}</p> : null}
      <dl className={s.jobCoFacts}>
        {facts.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <a className={s.coAll} href={linkTo(`${BOARD_PATHS.company}/${slug}`, false)}>
        <Logo company={job.company} src={job.logo} />
        {company.jobs === 1
          ? fmt(t.seeCompany, { company: job.company })
          : fmt(t.seeAll, { count: n(company.jobs), company: job.company })}
      </a>
    </section>
  );
}
