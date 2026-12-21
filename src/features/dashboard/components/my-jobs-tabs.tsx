"use client";

import { picture } from "@/lib/assets/pictures";
import Link from "next/link";
import { ROUTES } from "@/components/site/routes";
import { useFormat, useMessages } from "@/i18n/client";
import { useApplications } from "@/features/applications/components/use-applications";
import { useSettled } from "./hover-intent";
import { LinkPending } from "./link-pending";

// The top of My jobs: its title, then its two sides, the jobs that fit and the ones being applied to. Plain links, so
// each page stays as it was.
export function MyJobsHeader({ current }: { current: "matches" | "applications" }) {
  const { myJobs } = useMessages("dashboard");
  const format = useFormat();
  const { items } = useApplications();
  // The other tab's page comes in once this one has settled, so a click needs no server trip.
  const settled = useSettled();
  const tabs = [
    { key: "matches", href: ROUTES.dashboardJobs, label: myJobs.matches, count: 0 },
    {
      key: "applications",
      href: ROUTES.dashboardApplications,
      label: myJobs.applications,
      count: items.length,
    },
  ];
  return (
    <header className="-mt-2.5 flex justify-between gap-8 border-b border-(--line) max-lg:mt-0">
      <div className="flex min-w-0 flex-1 flex-col">
        <h1 className="text-[42px]/[1.1] text-(--ink) max-sm:text-[34px]">{myJobs.title}</h1>
        <p className="mt-1.5 max-w-[60ch] text-[16px]/[1.55] text-(--ink-2) max-sm:text-[15.5px]">
          {myJobs.lead}
        </p>
        <nav aria-label={myJobs.title} className="mt-auto">
          <ul className="mt-6.5 -mb-px flex gap-7 max-sm:mt-4">
            {tabs.map((tab) => (
              <li key={tab.key}>
                <Link
                  href={tab.href}
                  prefetch={settled}
                  aria-current={current === tab.key ? "page" : undefined}
                  className="relative flex h-11.5 items-center gap-2 border-b-3 border-transparent text-[16px] font-medium whitespace-nowrap text-(--ink-2) transition-[color] hover:text-(--ink) aria-[current=page]:border-(--paint-blue) aria-[current=page]:text-(--ink)"
                >
                  {tab.label}
                  {tab.count > 0 ? (
                    <span className="min-w-5.5 rounded-full bg-(--paint-blue-soft) px-1.75 text-center text-[13px]/5.5 font-semibold text-(--paint-blue-ink) tabular-nums">
                      {format.number(tab.count)}
                    </span>
                  ) : null}
                  <LinkPending variant="bar" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- already the right size and format */}
      <img
        className="mr-3 w-44 flex-none self-end max-[861px]:hidden"
        src={picture("/board/my-jobs.avif")}
        width={352}
        height={277}
        alt=""
        loading="lazy"
        decoding="async"
      />
    </header>
  );
}
