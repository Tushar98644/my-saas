"use client";

import { BOARD_PATHS } from "@/features/board/components/site-nav";
import { ROUTES } from "@/components/site/routes";
import { useMessages } from "@/i18n/client";
import { HOME_CARD, HOME_LINK, HomeSection } from "./section";
import type { HomeMatches } from "./use-home-matches";

// Free sees five matches a day, so the page never shows more than anyone can open.
export const HOME_MATCHES = 5;

const NOTE = "px-6 py-[22px] text-[15px] leading-[1.55] text-(--ink-2)";
const ROW = "not-first:border-t not-first:border-(--line)";

// The closest jobs from My jobs' own list, best first; each opens its own post.
export function TopMatches({ matches }: { matches: HomeMatches }) {
  const { home, matches: t } = useMessages("dashboard");
  const { card } = useMessages("jobs");
  const data = matches.status === "ready" ? matches.data : null;
  const jobs = data?.jobs.slice(0, HOME_MATCHES) ?? [];
  return (
    <HomeSection
      id="top-matches"
      title={home.topMatches}
      all={{ href: ROUTES.dashboardJobs, label: t.seeAll }}
    >
      <div className={HOME_CARD} aria-busy={matches.status === "loading" || undefined}>
        {matches.status === "loading" ? (
          <>
            <p role="status" className="sr-only">
              {t.loading}
            </p>
            <ul aria-hidden>
              {Array.from({ length: HOME_MATCHES }, (_, index) => (
                <li key={index} className={`${ROW} h-[71px]`} />
              ))}
            </ul>
          </>
        ) : matches.status === "error" ? (
          <p className={NOTE}>
            {t.failed}{" "}
            <button type="button" className={HOME_LINK} onClick={matches.retry}>
              {t.tryAgain}
            </button>
          </p>
        ) : jobs.length === 0 ? (
          <p className={NOTE}>{data ? t.none : t.open}</p>
        ) : (
          <ul aria-label={t.list}>
            {jobs.map(({ id, title, company, location, match }) => (
              <li key={id} className={ROW}>
                <a
                  href={`${BOARD_PATHS.jobs}?job=${encodeURIComponent(id)}`}
                  className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-[18px] gap-y-0.5 px-[22px] py-[15px] text-(--ink) focus-visible:rounded-2xl focus-visible:-outline-offset-3 max-sm:px-[18px] max-sm:py-3.5"
                >
                  <span>
                    <b className="block truncate text-[16px] leading-[1.4] font-semibold tracking-[-0.01em] group-hover:underline group-hover:decoration-(--paint-sky) group-hover:decoration-2 group-hover:underline-offset-4 max-sm:text-pretty max-sm:whitespace-normal">
                      {title}
                    </b>
                    <span className="block truncate text-[14.5px] leading-normal text-(--ink-2)">
                      {[company, ...location.split(" · ")].filter(Boolean).join(", ")}
                    </span>
                  </span>
                  {match.label && match.label !== "stretch" ? (
                    <em
                      className="rounded-full bg-(--paint-iris-soft) px-[11px] py-[3px] text-[13px] leading-5 font-medium whitespace-nowrap text-(--paint-iris-ink) not-italic data-[match=strong]:bg-(--paint-blue-soft) data-[match=strong]:text-(--paint-blue-ink)"
                      data-match={match.label}
                    >
                      {card[match.label]}
                    </em>
                  ) : null}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </HomeSection>
  );
}
