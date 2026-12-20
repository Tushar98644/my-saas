"use client";

// Otto's word at the top of the right column: the one next step that helps this person most.
import { Otto } from "@/components/mascot/otto";
import { ROUTES } from "@/components/site/routes";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import s from "./board.module.css";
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
    <section className={s.ottoNote} aria-label={t.label} aria-busy={pending}>
      <span className={s.noteOtto} aria-hidden>
        <Otto pose="wave" size={53} animated={false} />
      </span>
      <div className={cn(s.noteWords, pending && s.noteWait)}>
        <h5>{title}</h5>
        <p>{text}</p>
      </div>
      <div className={cn(s.noteActs, pending && s.noteWait)}>
        {hasResume ? (
          byFit ? null : (
            <button type="button" onClick={onFit}>
              {t.closest}
            </button>
          )
        ) : (
          <a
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
          <button type="button" onClick={() => window.dispatchEvent(new Event(START_TOUR))}>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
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
