import { useMessages } from "@/i18n/client";
import type { PageDoor } from "@/features/board/lib/page-door";
import type { BoardJob } from "../data/types";
import { JobRow } from "../job/job-row";
import { openProSheet } from "../pro/pro-sheet";
import { LockIcon } from "../ui/icons";
import { useSignInLink } from "../ui/links";
import { btn } from "../ui/ui";
import { useBoardWords } from "../ui/words";

const noop = () => {};

// A page of a search they may not see yet: the first page's rows, blurred, under one card saying what opens it, a free
// account or Pro. Nothing more is loaded.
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
  // As the rows of the list it stands in for (job-row.tsx).
  compact: boolean;
  own?: boolean;
}) {
  const { t, count } = useBoardWords();
  const nav = useMessages("boardFrame").nav;
  const signIn = useSignInLink();
  const free = door === "account";
  const line = free ? t.jobs.lockFree.line : count(t.jobs.lockLine, total);
  return (
    <div className="relative min-h-90">
      <div aria-hidden inert className="pointer-events-none blur-[5px] select-none">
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
      </div>
      <div className="absolute inset-x-3 top-8 mx-auto max-w-110 rounded-2xl border border-rule bg-white px-6 pt-5 pb-6 text-center">
        <span className="mx-auto mb-2.5 grid size-9 place-items-center rounded-full bg-[#f7f8fc]">
          <LockIcon />
        </span>
        <p className="text-[16px] font-semibold text-neutral-950">
          {free ? t.jobs.lockFree.title : t.jobs.lockTitle}
        </p>
        <p className="mt-1 text-[14px] text-neutral-600">{line}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2.5">
          {free ? (
            <a className={btn("ink", "md", "max-sm:h-11")} {...signIn}>
              {t.jobs.lockFree.button}
            </a>
          ) : (
            <button
              type="button"
              className={btn("ink", "md", "max-sm:h-11")}
              onClick={() => openProSheet(line)}
            >
              {nav.getPro}
            </button>
          )}
          {free || signedIn ? null : (
            <a className={btn("light", "md", "max-sm:h-11")} {...signIn}>
              {nav.signIn}
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
