"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { FREE_JOB_MATCHES } from "@/config/plans";
import { fmt } from "@/i18n/fmt";
import { WORK_KINDS } from "@/lib/board/kinds";
import type { StartupLinks } from "@/lib/board/startup-links";
import { EMPLOYMENT_TYPES, SENIORITIES } from "@/lib/job-feed/types";
import { cn } from "@/lib/utils";
import { WORKPLACES } from "./address";
import s from "./board.module.css";
import b from "./browse.module.css";
import { Flag } from "./flag";
import g from "./pages.module.css";
import { type Picture, Sketch } from "./picks";
import type { BoardFacets, BoardQuery } from "./types";
import { useBoardWords } from "./words";

// How old a job on the board can be (src/lib/board/search.ts oldestShown).
const DAYS_SHOWN = 90;
const FIRST = 10;

type Choice = { key: string; label: string; n: number; code?: string } & (
  { patch: Partial<BoardQuery> } | { href: string }
);

function Group({
  id,
  title,
  picture,
  choices,
  onPick,
  flags = false,
  more,
}: {
  id: string;
  title: string;
  picture: Picture;
  choices: Choice[];
  onPick: (patch: Partial<BoardQuery>) => void;
  flags?: boolean;
  more?: ReactNode;
}) {
  const words = useBoardWords();
  const [all, setAll] = useState(false);
  if (!choices.length) return null;
  return (
    <section className={b.group} data-group={id} aria-labelledby={`browse-${id}`}>
      <h3 id={`browse-${id}`}>
        <Sketch name={picture} size={26} />
        {title}
      </h3>
      {/* Every choice is in the page, so search engines find the startup pages behind the button too. */}
      <ul>
        {choices.map((choice, i) => {
          const inside = (
            <>
              {choice.code ? (
                flags ? (
                  <Flag code={choice.code} className={b.flag} />
                ) : (
                  <i className={b.flag} />
                )
              ) : null}
              <span>{choice.label}</span>
              <small>{words.n(choice.n)}</small>
            </>
          );
          return (
            <li key={choice.key} hidden={i >= FIRST && !all}>
              {"href" in choice ? (
                <a href={choice.href}>{inside}</a>
              ) : (
                <button type="button" onClick={() => onPick(choice.patch)}>
                  {inside}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {choices.length > FIRST || more ? (
        <p>
          {choices.length > FIRST ? (
            <button type="button" aria-expanded={all} onClick={() => setAll(!all)}>
              {all ? words.t.filters.fewer : fmt(words.t.filters.all, { count: choices.length })}
            </button>
          ) : null}
          {more}
        </p>
      ) : null}
    </section>
  );
}

// Under the list: every way into it, with how many jobs each one has, then what people ask about the board.
export function Browse({
  facets,
  startups,
  onPick,
}: {
  // The counts of every open job, whatever the search above.
  facets: BoardFacets | null;
  startups: StartupLinks | null;
  onPick: (patch: Partial<BoardQuery>) => void;
}) {
  const words = useBoardWords();
  const t = words.t.browse;
  const box = useRef<HTMLDivElement>(null);
  // The flags are one file of every country: fetched once someone scrolls near them.
  const [near, setNear] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setNear(true);
        watch.disconnect();
      },
      { rootMargin: "400px" },
    );
    if (box.current) watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  const some = (choices: Choice[]) => choices.filter(({ n }) => n > 0);
  const most = (choices: Choice[]) => some(choices).sort((x, y) => y.n - x.n);
  const kinds = most(
    WORK_KINDS.map((kind) => ({
      key: kind,
      label: words.kind(kind),
      n: facets?.role?.[kind] ?? 0,
      patch: { role: [kind] },
    })),
  );
  const countries = some(
    (facets?.country ?? []).map(({ code, n }) => ({
      key: code,
      code,
      label: words.country(code),
      n,
      patch: { country: [code] },
    })),
  );
  const ways = some([
    ...WORKPLACES.map((place) => ({
      key: place,
      label: words.workplace(place),
      n: facets?.workplace[place] ?? 0,
      patch: { workplace: [place] },
    })),
    ...SENIORITIES.map((level) => ({
      key: level,
      label: words.level(level),
      n: facets?.level[level] ?? 0,
      patch: { level: [level] },
    })),
    ...EMPLOYMENT_TYPES.filter((type) => type !== "full_time").map((type) => ({
      key: type,
      label: words.type(type),
      n: facets?.type?.[type] ?? 0,
      patch: { type: [type] },
    })),
    {
      key: "pay",
      label: words.t.filters.pay,
      n: facets?.pay ?? 0,
      patch: { pay: true },
    },
    {
      key: "visa",
      label: words.t.filters.visa,
      n: facets?.visa ?? 0,
      patch: { visa: true },
    },
  ]);
  const links = (startups?.links ?? []).map((link) => ({ key: link.href, ...link }));

  return (
    <>
      {facets || links.length ? (
        <section className={b.browse} aria-labelledby="browse">
          <h2 id="browse" className={g.h2}>
            {t.title}
          </h2>
          <p className={b.lede}>{t.lede}</p>
          <div ref={box} className={b.groups}>
            <Group id="kinds" title={t.kinds} picture="job" choices={kinds} onPick={onPick} />
            <Group
              id="countries"
              title={t.countries}
              picture="world"
              choices={countries}
              onPick={onPick}
              flags={near}
            />
            <Group id="ways" title={t.ways} picture="level" choices={ways} onPick={onPick} />
            <Group
              id="startups"
              title={t.startups}
              picture="startup"
              choices={links}
              onPick={onPick}
              more={startups ? <a href={startups.all}>{t.allStartups}</a> : null}
            />
          </div>
        </section>
      ) : null}
      <section className={b.ask} aria-labelledby="board-questions">
        <h2 id="board-questions" className={g.h2}>
          {t.questions}
        </h2>
        <div className={cn(s.faq, g.faq)}>
          {Object.entries(t.faq).map(([key, { q, a }]) => (
            <details key={key}>
              <summary>{q}</summary>
              <p>{fmt(a, { days: DAYS_SHOWN, count: FREE_JOB_MATCHES })}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
