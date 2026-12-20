"use client";

import Link from "next/link";
import { Logo } from "@/components/board/logo";
import { useJobFacts } from "@/components/dashboard/jobs/use-job-facts";
import { useMe } from "@/components/account/use-me";
import { buttonClasses } from "@/components/ui/button";
import { useMessages } from "@/i18n/client";
import { jobHref } from "./job-origin";
import s from "./tailor.module.css";

export type JobBarProps = {
  title: string;
  company: string;
  jobId: string | undefined;
  onChange?: () => void;
};

// The job all of this is for, always on top, with the way back to it.
export function JobBar({ title, company, jobId, onChange }: JobBarProps) {
  const { user } = useMe();
  const { factsOf, logoOf } = useJobFacts(
    user && jobId ? [jobId] : [],
    user && company ? [company] : [],
  );
  const { bar: t, pastedPost } = useMessages("studioTailor");
  return (
    <section aria-label={t.label} className={s.bar}>
      {company ? (
        <Logo
          company={company}
          src={factsOf(jobId ?? null)?.logo ?? logoOf(company)}
          className={s.logo}
        />
      ) : null}
      <p className={s.job}>
        <b>{title || company || pastedPost}</b>
        {title && company ? <span>{company}</span> : null}
      </p>
      <div className={s.barKeys}>
        {onChange ? (
          <button
            type="button"
            onClick={onChange}
            className={buttonClasses({ variant: "ghost", size: "sm" })}
          >
            {t.change}
          </button>
        ) : null}
        {jobId ? (
          <Link
            href={jobHref(jobId)}
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            {t.back}
          </Link>
        ) : null}
      </div>
    </section>
  );
}
