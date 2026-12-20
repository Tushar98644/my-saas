import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import s from "./board.module.css";
import { Icon } from "./icons";
import { pageNumbers } from "./page-numbers";
import p from "./paging.module.css";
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
    <nav className={cn(s.more, p.paging)} aria-label={t.jobs.pages}>
      <button
        type="button"
        className={p.step}
        disabled={page <= 1}
        aria-label={t.jobs.previous}
        onClick={() => onTurn(page - 1)}
      >
        <Icon name="back" size={17} />
        <span>{t.jobs.previous}</span>
      </button>
      <ol>
        {pageNumbers(page, pages).map((each) =>
          typeof each === "number" ? (
            <li key={each} className={cn(Math.abs(each - page) === 1 && p.beside)}>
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
            <li key={each} aria-hidden className={p.gap}>
              …
            </li>
          ),
        )}
      </ol>
      <button
        type="button"
        className={p.step}
        disabled={page >= pages}
        aria-label={t.jobs.next}
        onClick={() => onTurn(page + 1)}
      >
        <span>{t.jobs.next}</span>
        <Icon name="next" size={17} />
      </button>
    </nav>
  );
}
