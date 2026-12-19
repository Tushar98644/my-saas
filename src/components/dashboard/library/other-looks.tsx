"use client";

import { useRouter } from "next/navigation";
import { useProTools } from "@/components/account/pro-tools";
import { openFormat } from "@/components/formats/apply-format";
import { ROUTES } from "@/components/site/routes";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { isProTemplate, TEMPLATE_LIST, templateOf } from "@/lib/pdf/templates";
import { resumeTitle } from "@/lib/resume/ops";
import type { Resume } from "@/lib/resume/schema";
import { useStudioStore } from "@/lib/store/resume-store";
import { ResumeThumbnail } from "../resume-thumbnail";
import s from "./start.module.css";

// The person's own words in every format, so a look is chosen by seeing it. Opens the download step, where the plan applies.
export function OtherLooks({ resume }: { resume: Resume }) {
  const { library, start } = useMessages("dashboard");
  const router = useRouter();
  const pro = useProTools();
  const title = resumeTitle(resume);
  const now = templateOf(resume);
  return (
    <section aria-labelledby="other-looks">
      <h2 id="other-looks" data-app-title="" className={s.title}>
        {library.looksTitle}
      </h2>
      <p className={s.lead}>{fmt(library.looksText, { title })}</p>
      <ul className={s.looks}>
        {TEMPLATE_LIST.map(({ id, name }) => (
          <li key={id}>
            <button
              type="button"
              aria-label={fmt(library.useLook, { title, name })}
              data-now={id === now || undefined}
              onClick={() => {
                openFormat(useStudioStore.getState(), id, resume.id);
                router.push(ROUTES.studio);
              }}
            >
              <ResumeThumbnail resume={resume} template={id} className={s.look} />
              <b>
                {name}
                {pro === false && isProTemplate(id) ? <em className={s.pro}>Pro</em> : null}
              </b>
              {id === now ? library.lookNow : start.looks[id]}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
