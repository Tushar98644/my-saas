"use client";

import Link from "next/link";
import { BOARD_PATHS } from "@/components/board/site-nav";
import { ROUTES } from "@/components/site/routes";
import { useMessages } from "@/i18n/client";
import s from "./home.module.css";
import type { HomeMatches } from "./use-home-matches";

// Free sees five matches a day, so the page never shows more than anyone can open.
export const HOME_MATCHES = 5;

// The closest jobs from My jobs' own list, best first; each opens its own post.
export function TopMatches({ matches }: { matches: HomeMatches }) {
  const { home, matches: t } = useMessages("dashboard");
  const { card } = useMessages("jobs");
  const data = matches.status === "ready" ? matches.data : null;
  const jobs = data?.jobs.slice(0, HOME_MATCHES) ?? [];
  return (
    <section aria-labelledby="top-matches">
      <div className={s.headRow}>
        <h2 id="top-matches" data-app-title="" className={s.title}>
          {home.topMatches}
        </h2>
        <Link href={ROUTES.dashboardJobs} className={s.link}>
          {t.seeAll}
        </Link>
      </div>
      <div className={s.card} aria-busy={matches.status === "loading" || undefined}>
        {matches.status === "loading" ? (
          <>
            <p role="status" className="sr-only">
              {t.loading}
            </p>
            <ul className={s.jobs} aria-hidden>
              {Array.from({ length: HOME_MATCHES }, (_, index) => (
                <li key={index} className={s.wait} />
              ))}
            </ul>
          </>
        ) : matches.status === "error" ? (
          <p className={s.note}>
            {t.failed}{" "}
            <button type="button" className={s.link} onClick={matches.retry}>
              {t.tryAgain}
            </button>
          </p>
        ) : jobs.length === 0 ? (
          <p className={s.note}>{data ? t.none : t.open}</p>
        ) : (
          <ul aria-label={t.list} className={s.jobs}>
            {jobs.map(({ id, title, company, location, match }) => (
              <li key={id}>
                <a href={`${BOARD_PATHS.jobs}?job=${encodeURIComponent(id)}`}>
                  <span>
                    <b>{title}</b>
                    <span>{[company, ...location.split(" · ")].filter(Boolean).join(", ")}</span>
                  </span>
                  {match.label && match.label !== "stretch" ? (
                    <em className={s.match} data-match={match.label}>
                      {card[match.label]}
                    </em>
                  ) : null}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
