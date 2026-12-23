import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import { Icon } from "../ui/icons";
import { useBoardWords } from "../ui/words";

// The numbers under a list: the first page, the last, and the ones around the open one. A gap of one page is that page.
function pageNumbers(page: number, pages: number): (number | "before" | "after")[] {
  const from = page <= 4 ? 2 : page >= pages - 3 ? Math.max(2, pages - 4) : page - 1;
  const to = page <= 4 ? Math.min(pages - 1, 5) : page >= pages - 3 ? pages - 1 : page + 1;
  const out: (number | "before" | "after")[] = [1];
  if (from === 3) out.push(2);
  else if (from > 3) out.push("before");
  for (let each = from; each <= to; each++) out.push(each);
  if (to === pages - 2) out.push(pages - 1);
  else if (to < pages - 2) out.push("after");
  if (pages > 1) out.push(pages);
  return out;
}

// The pages of a list by number, with the ones beside them: the same on every list.
export function Pages({
  page,
  pages,
  onTurn,
  onNear,
}: {
  page: number;
  pages: number;
  onTurn: (page: number) => void;
  // On the way to Next: its page can be asked for already.
  onNear?: (page: number) => void;
}) {
  const { t, n } = useBoardWords();
  return (
    <nav
      className="flex items-center justify-center gap-2.5 border-t border-rule px-5 py-3.5 text-[14px] text-neutral-600 max-sm:gap-0.5 max-sm:px-1 max-sm:py-3 [&_button]:inline-flex [&_button]:h-9.5 [&_button]:min-w-9.5 [&_button]:cursor-pointer [&_button]:items-center [&_button]:justify-center [&_button]:gap-1.25 [&_button]:rounded-full [&_button]:text-[14px] [&_button]:font-medium [&_button]:whitespace-nowrap [&_button]:text-neutral-950 [&_button]:tabular-nums [&_button]:transition-[background-color] [&_button]:duration-150 [&_button]:hover:bg-page [&_button]:disabled:cursor-default [&_button]:disabled:bg-transparent [&_button]:disabled:opacity-35 max-sm:[&_button]:h-11 max-sm:[&_button]:min-w-10.5 [&_button[aria-current]]:cursor-default [&_button[aria-current]]:bg-paint-iris-soft [&_button[aria-current]]:text-paint-iris-ink [&_button[aria-current]]:shadow-[inset_0_0_0_1.5px_var(--color-paint-iris)] [&_li_button]:px-2.25 max-sm:[&_li_button]:px-1.75 [&>button]:px-3.5"
      aria-label={t.jobs.pages}
    >
      <button
        type="button"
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
        disabled={page >= pages}
        aria-label={t.jobs.next}
        onPointerEnter={() => page < pages && onNear?.(page + 1)}
        onFocus={() => onNear?.(page + 1)}
        onClick={() => onTurn(page + 1)}
      >
        <span className="max-sm:hidden">{t.jobs.next}</span>
        <Icon name="next" size={17} />
      </button>
    </nav>
  );
}
