"use client";

import { ViewLink } from "@/features/dashboard/components/view-link";
import { Logo } from "@/features/board/components/ui/logo";
import { useJobFacts } from "@/features/jobs/components/use-job-facts";
import { useMe } from "@/features/account/components/use-me";
import { buttonClasses } from "@/components/ui/button";
import { useMessages } from "@/i18n/client";
import { jobHref } from "./job-origin";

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
    <section
      aria-label={t.label}
      className="flex items-center gap-3 rounded-2xl border border-(--line) bg-white px-3 py-2.5 max-sm:flex-wrap"
    >
      {company ? (
        <Logo
          company={company}
          src={factsOf(jobId ?? null)?.logo ?? logoOf(company)}
          className="size-10 rounded-[10px]"
        />
      ) : null}
      <p className="min-w-0 flex-1 text-[13.5px] leading-[19px] text-(--ink-2)">
        <b className="block truncate text-[15px] leading-[21px] font-semibold text-(--ink) max-sm:whitespace-normal">
          {title || company || pastedPost}
        </b>
        {title && company ? <span className="block truncate">{company}</span> : null}
      </p>
      <div className="flex flex-none gap-1.5 max-sm:flex-[1_0_100%] max-sm:*:min-h-10 max-sm:*:flex-1">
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
          <ViewLink
            href={jobHref(jobId)}
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            {t.back}
          </ViewLink>
        ) : null}
      </div>
    </section>
  );
}
