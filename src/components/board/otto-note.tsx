"use client";

// Otto's word at the top of the right column: the one next step that helps this person most.
import { ROUTES } from "@/components/site/routes";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import s from "./board.module.css";
import { BOARD_PATHS, useBoardHref } from "./links";
import { START_TOUR } from "./otto-director";
import { useBoardWords } from "./words";

export function OttoNote({
  signedIn,
  hasResume,
  byFit,
  newToday,
  onFit,
}: {
  signedIn: boolean;
  hasResume: boolean;
  byFit: boolean;
  newToday: number;
  onFit: () => void;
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
    <section className={s.ottoNote} aria-label={t.label}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/otto-sensei-mark.svg" alt="" width={44} height={44} />
      <div>
        <h5>{title}</h5>
        <p>{text}</p>
        <div className={s.ottoActs}>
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
              {t.tour} <span>{t.tourTime}</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
