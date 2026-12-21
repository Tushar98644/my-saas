import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import { Icon } from "./icons";
import { pageNumbers } from "./page-numbers";
import { useBoardWords } from "./words";

// The pages of a list by number, with the ones beside them: the same on every list.
export function Pages({
  page,
  pages,
  onTurn,
}: {
  page: number;
  pages: number;
  onTurn: (page: number) => void;
}) {
  const { t, n } = useBoardWords();
  return (
    <nav
      className="b-more flex items-center justify-center gap-2.5 border-t border-rule px-5 py-3.5 text-[14px] text-neutral-600 max-sm:gap-0.5 max-sm:px-1 max-sm:py-3"
      aria-label={t.jobs.pages}
    >
      <button
        type="button"
        className="inline-flex h-9.5 min-w-9.5 cursor-pointer items-center justify-center gap-1.25 rounded-full px-3.5 text-[14px] font-medium whitespace-nowrap text-neutral-950 tabular-nums transition-[background-color] duration-150 hover:bg-page disabled:cursor-default disabled:bg-transparent disabled:opacity-35 max-sm:h-11 max-sm:min-w-10.5 [&[aria-current]]:cursor-default [&[aria-current]]:bg-paint-iris-soft [&[aria-current]]:text-paint-iris-ink [&[aria-current]]:shadow-[inset_0_0_0_1.5px_var(--color-paint-iris)]"
        disabled={page <= 1}
        aria-label={t.jobs.previous}
        onClick={() => onTurn(page - 1)}
      >
        <Icon name="back" size={17} />
        <span className="max-sm:hidden">{t.jobs.previous}</span>
      </button>
      <ol className="flex items-center gap-0.75 max-sm:gap-px">
        {pageNumbers(page, pages).map((each) =>
          typeof each === "number" ? (
            <li
              key={each}
              className={cn(
                Math.abs(each - page) === 1 && "max-[401px]:[&:not(:nth-child(1))]:not-last:hidden",
              )}
            >
              <button
                className="inline-flex h-9.5 min-w-9.5 cursor-pointer items-center justify-center gap-1.25 rounded-full px-2.25 text-[14px] font-medium whitespace-nowrap text-neutral-950 tabular-nums transition-[background-color] duration-150 hover:bg-page disabled:cursor-default disabled:bg-transparent disabled:opacity-35 max-sm:h-11 max-sm:min-w-10.5 max-sm:px-1.75 max-sm:py-0 [&[aria-current]]:cursor-default [&[aria-current]]:bg-paint-iris-soft [&[aria-current]]:text-paint-iris-ink [&[aria-current]]:shadow-[inset_0_0_0_1.5px_var(--color-paint-iris)]"
                type="button"
                aria-current={each === page ? "page" : undefined}
                aria-label={fmt(t.jobs.page, { page: n(each), pages: n(pages) })}
                onClick={() => each !== page && onTurn(each)}
              >
                {n(each)}
              </button>
            </li>
          ) : (
            <li key={each} aria-hidden className="w-5.5 text-center text-neutral-600">
              …
            </li>
          ),
        )}
      </ol>
      <button
        type="button"
        className="inline-flex h-9.5 min-w-9.5 cursor-pointer items-center justify-center gap-1.25 rounded-full px-3.5 text-[14px] font-medium whitespace-nowrap text-neutral-950 tabular-nums transition-[background-color] duration-150 hover:bg-page disabled:cursor-default disabled:bg-transparent disabled:opacity-35 max-sm:h-11 max-sm:min-w-10.5 [&[aria-current]]:cursor-default [&[aria-current]]:bg-paint-iris-soft [&[aria-current]]:text-paint-iris-ink [&[aria-current]]:shadow-[inset_0_0_0_1.5px_var(--color-paint-iris)]"
        disabled={page >= pages}
        aria-label={t.jobs.next}
        onClick={() => onTurn(page + 1)}
      >
        <span className="max-sm:hidden">{t.jobs.next}</span>
        <Icon name="next" size={17} />
      </button>
    </nav>
  );
}
