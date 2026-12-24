import { useMessages } from "@/i18n/client";
import type { ReactNode } from "react";
import type { PageDoor } from "@/features/board/lib/page-door";
import { useLimitReached } from "@/lib/analytics/free-limit";
import type { BoardJob } from "../data/types";
import { JobRow } from "../job/job-row";
import { openProSheet } from "../pro/pro-sheet";
import { useSignInLink } from "../ui/links";
import { btn } from "../ui/ui";
import { useBoardWords } from "../ui/words";

const noop = () => {};

export function PageLock({
  door,
  jobs,
  total,
  signedIn,
  compact,
  own,
}: {
  door: PageDoor;
  jobs: BoardJob[];
  total: number;
  signedIn: boolean;
  compact: boolean;
  own?: boolean;
}) {
  const { t, count } = useBoardWords();
  return (
    <ListLock door={door} proLine={count(t.jobs.lockLine, total)} signedIn={signedIn}>
      {jobs.slice(0, 8).map((job) => (
        <JobRow
          key={job.id}
          job={job}
          fit={null}
          selected={false}
          seen={false}
          compact={compact}
          own={own}
          onOpen={noop}
        />
      ))}
    </ListLock>
  );
}

export function ListLock({
  door,
  proLine,
  signedIn,
  children,
}: {
  door: PageDoor;
  proLine: string;
  signedIn: boolean;
  children: ReactNode;
}) {
  const { t } = useBoardWords();
  const nav = useMessages("boardFrame").nav;
  const signIn = useSignInLink();
  const free = door === "account";
  useLimitReached(free ? "pages_signed_out" : "pages_free");
  const line = free ? t.jobs.lockFree.line : proLine;
  return (
    <div className="relative min-h-72">
      <div
        aria-hidden
        inert
        className="pointer-events-none max-h-110 overflow-hidden mask-b-from-60% blur-[5px] select-none"
      >
        {children}
      </div>
      <section
        aria-labelledby="page-lock"
        className="absolute inset-x-3 top-9 mx-auto max-w-105 rounded-2xl bg-white px-6 pt-5 pb-6 text-center shadow-lift max-sm:px-5"
      >
        <h2 id="page-lock" className="text-[17px] leading-snug font-semibold text-neutral-950">
          {free ? t.jobs.lockFree.title : t.jobs.lockTitle}
        </h2>
        <p className="mt-1 text-[14px] leading-normal text-balance text-neutral-600">{line}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2.5">
          {free ? (
            <a className={btn("ink", "md", "max-sm:h-11")} {...signIn}>
              {t.jobs.lockFree.button}
            </a>
          ) : (
            <button
              type="button"
              className={btn("ink", "md", "max-sm:h-11")}
              data-pro
              onClick={() => openProSheet("pages", line)}
            >
              {nav.getPro}
            </button>
          )}
          {signedIn ? null : (
            <a className={btn("light", "md", "max-sm:h-11")} {...signIn}>
              {nav.signIn}
            </a>
          )}
        </div>
      </section>
    </div>
  );
}
