"use client";

import { ROUTES } from "@/components/site/routes";
import { useMessages } from "@/i18n/client";
import { resumeTitle } from "@/features/resume/lib/ops";
import type { Resume } from "@/features/resume/lib/schema";
import { useNextFix } from "../library/use-next-fix";
import { ResumeThumbnail } from "../resume-thumbnail";
import type { StudioActions } from "../use-studio-actions";
import { HOME_CARD, HOME_LINK, HomeSection } from "./section";

// The resume the matches come from: its page, and the one thing to fix in it.
export function ResumeState({ resume, studio }: { resume: Resume; studio: StudioActions }) {
  const { home, card } = useMessages("dashboard");
  const fix = useNextFix(resume, studio);
  return (
    <HomeSection
      id="home-resume"
      title={home.yourResume}
      all={{ href: ROUTES.dashboardResumes, label: home.allResumes }}
    >
      <div
        className={`${HOME_CARD} grid grid-cols-[92px_minmax(0,1fr)] gap-5 py-[18px] pr-[22px] pl-[18px] max-sm:py-4 max-sm:pr-[18px] max-sm:pl-4`}
      >
        <ResumeThumbnail
          resume={resume}
          className="self-start rounded-sm shadow-[0_0_0_1px_rgb(17_17_17/0.12)]"
        />
        <div>
          <h3 className="text-[16px] leading-[1.4] font-semibold wrap-anywhere text-(--ink)">
            {resumeTitle(resume)}
          </h3>
          <p className="mt-1 text-[14.5px] leading-normal text-(--ink-2)">{fix.label}</p>
          <button type="button" className={HOME_LINK} onClick={fix.go}>
            {fix.cta?.label ?? card.open}
          </button>
        </div>
      </div>
    </HomeSection>
  );
}
