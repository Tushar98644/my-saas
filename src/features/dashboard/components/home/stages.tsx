"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useSessionUserId } from "@/features/account/components/sign-in/session-user";
import { useFormat, useMessages } from "@/i18n/client";
import { useAppQueryClient } from "@/lib/queries/client";
import { savedJobsQuery, savedPostsQuery } from "@/lib/queries/options";
import type { Resume } from "@/features/resume/lib/schema";
import { useWithOlder } from "@/features/resume/lib/sync/older-copies";
import { columnOf, toApplyItems } from "@/features/applications/components/board/board";
import { useApplications } from "@/features/applications/components/use-applications";
import { cn } from "@/lib/utils";
import { ViewLink } from "../view-link";
import { STAGE_TABS, stageHref } from "../my-jobs-stage";
import { HOME_CARD, HomeSection } from "./section";

const DOT: Record<string, string> = {
  applied: "bg-(--paint-blue)",
  interview: "bg-(--paint-iris)",
  offer: "bg-(--paint-coral)",
};

// Where each application stands, as My jobs names the stages. Nothing to show until there's one.
export function Stages({ resumes }: { resumes: readonly Resume[] }) {
  const { board: t, myJobs } = useMessages("dashboard");
  const format = useFormat();
  const userId = useSessionUserId() ?? "";
  const client = useAppQueryClient();
  const copies = useWithOlder(resumes);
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
          ? toApplyItems(saved.data ?? [], copies, applications.items, posts.data ?? []).length
          : at(stage),
    }));
  }, [applications.items, saved.data, posts.data, copies]);

  if (applications.status === "loading" || counts.every(({ count }) => count === 0)) return null;
  return (
    <HomeSection id="home-stages" title={t.tab}>
      <ul className={`${HOME_CARD} divide-y divide-(--line)`}>
        {counts.map(({ stage, count }) => (
          <li key={stage}>
            <ViewLink
              href={stageHref(stage)}
              className="grid min-h-[50px] grid-cols-[10px_minmax(0,1fr)_auto] items-center gap-[13px] px-[22px] text-[15px] text-(--ink) hover:bg-(--page) focus-visible:rounded-2xl focus-visible:-outline-offset-3 max-sm:px-[18px]"
            >
              <i
                aria-hidden
                className={cn("size-2.5 rounded-full", DOT[stage] ?? "bg-(--paint-sky)")}
              />
              {myJobs.stages[stage]}
              <b className="font-semibold tabular-nums">{format.number(count)}</b>
            </ViewLink>
          </li>
        ))}
      </ul>
    </HomeSection>
  );
}
