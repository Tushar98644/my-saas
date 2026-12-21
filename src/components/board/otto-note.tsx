"use client";

// Otto's word at the top of the right column: the one next step that helps this person most.
import { Otto } from "@/components/mascot/otto";
import { ROUTES } from "@/components/site/routes";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import { BOARD_PATHS, useBoardHref } from "./links";
import { START_TOUR } from "./otto-director";
import { useBoardWords } from "./words";

export function OttoNote({
  pending,
  signedIn,
  hasResume,
  byFit,
  newToday,
  onFit,
}: {
  // Who is reading isn't known yet: the words keep their place unseen, so nothing below jumps.
  pending: boolean;
  signedIn: boolean;
  hasResume: boolean;
  byFit: boolean;
  newToday: number;
  onFit?: () => void;
}) {
  const linkTo = useBoardHref();
  const { t: words, n } = useBoardWords();
  const t = words.note;
  const frame = useMessages("boardFrame");
  const [title, text] = !signedIn
    ? [t.newTitle, t.newText]
    : !hasResume
      ? [t.resumeTitle, t.resumeText]
      : byFit
        ? [t.fitTitle, t.fitText]
        : [newToday ? fmt(t.todayTitle, { count: n(newToday) }) : t.startTitle, t.startText];
  return (
    <section
      className="grid grid-cols-[78px_minmax(0,1fr)] gap-3 rounded-[24px] bg-white px-2 pt-2 pb-2.5 shadow-line [--noteGo:var(--color-pen-600)]"
      aria-label={t.label}
      aria-busy={pending}
    >
      <span className="grid place-items-center rounded-[18px] bg-[#e0e3fd] leading-[0]" aria-hidden>
        <Otto pose="wave" size={53} animated={false} />
      </span>
      <div className={cn("py-1.25 pr-1.5", pending && "invisible")}>
        <h5 className="font-title text-[21px] leading-[1.15] font-normal">{title}</h5>
        <p className="mt-1.25 text-[13px] leading-[1.45] text-pretty text-neutral-600">{text}</p>
      </div>
      <div className={cn("col-span-full flex flex-wrap gap-1.5", pending && "invisible")}>
        {hasResume ? (
          byFit ? null : (
            <button
              className="flex h-9.5 flex-[1_0_auto] cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 text-[13.5px] font-medium whitespace-nowrap text-neutral-950 shadow-[inset_0_0_0_1px_var(--color-neutral-200)] transition-[background-color,box-shadow] duration-150 first:bg-(--noteGo) first:font-semibold first:text-white first:shadow-none hover:shadow-[inset_0_0_0_1px_var(--color-neutral-950)] first:hover:bg-neutral-950"
              type="button"
              onClick={onFit}
            >
              {t.closest}
            </button>
          )
        ) : (
          <a
            className="flex h-9.5 flex-[1_0_auto] cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 text-[13.5px] font-medium whitespace-nowrap text-neutral-950 shadow-[inset_0_0_0_1px_var(--color-neutral-200)] transition-[background-color,box-shadow] duration-150 first:bg-(--noteGo) first:font-semibold first:text-white first:shadow-none hover:shadow-[inset_0_0_0_1px_var(--color-neutral-950)] first:hover:bg-neutral-950"
            href={
              signedIn
                ? ROUTES.dashboard
                : linkTo(BOARD_PATHS.signIn, false, { next: ROUTES.dashboard })
            }
          >
            {frame.nav.addResume}
          </a>
        )}
        {signedIn ? null : (
          <button
            className="flex h-9.5 flex-[1_0_auto] cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 text-[13.5px] font-medium whitespace-nowrap text-neutral-950 shadow-[inset_0_0_0_1px_var(--color-neutral-200)] transition-[background-color,box-shadow] duration-150 first:bg-(--noteGo) first:font-semibold first:text-white first:shadow-none hover:shadow-[inset_0_0_0_1px_var(--color-neutral-950)] first:hover:bg-neutral-950"
            type="button"
            onClick={() => window.dispatchEvent(new Event(START_TOUR))}
          >
            <svg
              className="flex-none text-(--noteGo)"
              width="16"
              height="16"
              viewBox="0 0 16 16"
              aria-hidden
            >
              <circle cx="8" cy="8" r="7.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M6.5 5.2v5.6L11 8z" fill="currentColor" />
            </svg>
            {t.tour}
          </button>
        )}
      </div>
    </section>
  );
}
