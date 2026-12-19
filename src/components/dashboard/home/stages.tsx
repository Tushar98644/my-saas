"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useMemo } from "react";
import { useSessionUserId } from "@/components/account/session-user";
import { useFormat, useMessages } from "@/i18n/client";
import { useAppQueryClient } from "@/lib/queries/client";
import { savedJobsQuery, savedPostsQuery } from "@/lib/queries/options";
import type { Resume } from "@/lib/resume/schema";
import { columnOf, toApplyItems } from "../applications/board/board";
import { useApplications } from "../applications/use-applications";
import { STAGE_TABS, stageHref } from "../my-jobs-stage";
import s from "./home.module.css";

// Where each application stands, as My jobs names the stages. Nothing to show until there's one.
export function Stages({ resumes }: { resumes: readonly Resume[] }) {
  const { board: t, myJobs } = useMessages("dashboard");
  const format = useFormat();
  const userId = useSessionUserId() ?? "";
  const client = useAppQueryClient();
  const applications = useApplications();
  const saved = useQuery({ ...savedJobsQuery(userId), enabled: userId !== "" }, client);
  const posts = useQuery({ ...savedPostsQuery(userId), enabled: userId !== "" }, client);

  const counts = useMemo(() => {
    const at = (stage: string) =>
      applications.items.filter((application) => columnOf(application.status) === stage).length;
    return STAGE_TABS.map((stage) => ({
      stage,
      count:
        stage === "to_apply"
          ? toApplyItems(saved.data ?? [], resumes, applications.items, posts.data ?? []).length
          : at(stage),
    }));
  }, [applications.items, saved.data, posts.data, resumes]);

  if (applications.status === "loading" || counts.every(({ count }) => count === 0)) return null;
  return (
    <section aria-labelledby="home-stages">
      <h2 id="home-stages" data-app-title="" className={s.title}>
        {t.tab}
      </h2>
      <ul className={`${s.card} ${s.stages}`}>
        {counts.map(({ stage, count }) => (
          <li key={stage}>
            <Link href={stageHref(stage)}>
              <i data-stage={stage} aria-hidden />
              {myJobs.stages[stage]}
              <b>{format.number(count)}</b>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
