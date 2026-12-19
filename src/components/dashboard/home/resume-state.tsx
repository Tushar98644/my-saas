"use client";

import Link from "next/link";
import { ROUTES } from "@/components/site/routes";
import { useMessages } from "@/i18n/client";
import { resumeTitle } from "@/lib/resume/ops";
import type { Resume } from "@/lib/resume/schema";
import { useNextFix } from "../resume-card";
import { ResumeThumbnail } from "../resume-thumbnail";
import type { StudioActions } from "../use-studio-actions";
import s from "./home.module.css";

// The resume the matches come from: its page, and the one thing to fix in it.
export function ResumeState({ resume, studio }: { resume: Resume; studio: StudioActions }) {
  const { home, card } = useMessages("dashboard");
  const fix = useNextFix(resume, studio);
  return (
    <section aria-labelledby="home-resume">
      <div className={s.headRow}>
        <h2 id="home-resume" data-app-title="" className={s.title}>
          {home.yourResume}
        </h2>
        <Link href={ROUTES.dashboardResumes} className={s.link}>
          {home.allResumes}
        </Link>
      </div>
      <div className={`${s.card} ${s.resume}`}>
        <ResumeThumbnail resume={resume} className={s.thumb} />
        <div>
          <h3>{resumeTitle(resume)}</h3>
          <p>{fix.label}</p>
          <button type="button" className={s.link} onClick={fix.go}>
            {fix.cta?.label ?? card.open}
          </button>
        </div>
      </div>
    </section>
  );
}
