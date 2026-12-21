"use client";

import { picture } from "@/lib/pictures";
import Link from "next/link";
import { ROUTES } from "@/components/site/routes";
import { useFormat, useMessages } from "@/i18n/client";
import { useApplications } from "./applications/use-applications";
import { useSettled } from "./hover-intent";
import { LinkPending } from "./link-pending";
import s from "./my-jobs.module.css";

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
    <header className={s.head}>
      <div className={s.words}>
        <h1 className={s.title}>{myJobs.title}</h1>
        <p className={s.lead}>{myJobs.lead}</p>
        <nav aria-label={myJobs.title}>
          <ul className={s.tabs}>
            {tabs.map((tab) => (
              <li key={tab.key}>
                <Link
                  href={tab.href}
                  prefetch={settled}
                  aria-current={current === tab.key ? "page" : undefined}
                  className={s.tab}
                >
                  {tab.label}
                  {tab.count > 0 ? (
                    <span className={s.count}>{format.number(tab.count)}</span>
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
        className={s.drawing}
        src={picture("/board/my-jobs.webp")}
        width={920}
        height={723}
        alt=""
        decoding="async"
      />
    </header>
  );
}
