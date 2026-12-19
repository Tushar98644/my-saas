import { cn } from "@/lib/utils";
import s from "./board.module.css";
import { fmt } from "@/i18n/fmt";
import { useBoardWords } from "./words";

// Previous and next page, the same on the board and a city's page.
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
    <nav className={s.more} aria-label={t.jobs.pages}>
      <button
        type="button"
        className={cn(s.btn, s.line, s.small)}
        disabled={page <= 1}
        onClick={() => onTurn(page - 1)}
      >
        {t.jobs.previous}
      </button>
      <span>{fmt(t.jobs.page, { page: n(page), pages: n(pages) })}</span>
      <button
        type="button"
        className={cn(s.btn, s.line, s.small)}
        disabled={page >= pages}
        onClick={() => onTurn(page + 1)}
      >
        {t.jobs.next}
      </button>
    </nav>
  );
}
