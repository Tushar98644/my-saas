"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { FREE_JOB_MATCHES } from "@/config/plans";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import {
  byJobs,
  GROUP_NAMES,
  KIND_GROUPS,
  kindsIn,
  WORK_KINDS,
  type WorkKind,
} from "@/features/board/lib/kinds";
import type { StartupLinks } from "@/features/board/lib/startup-links";
import { BOARD_LEVELS, EMPLOYMENT_TYPES } from "@/features/jobs/lib/types";
import { WORKPLACES } from "../search/address";
import { Flag } from "../ui/flag";
import { type Picture, Sketch } from "../search/picks";
import type { BoardFacets, BoardQuery } from "../data/types";
import { useBoardWords } from "../ui/words";
import { H2, Questions } from "../ui/ui";

// How old a job on the board can be (src/features/board/lib/search.ts oldestShown).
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
    <section data-group={id} aria-labelledby={`browse-${id}`}>
      <h3 id={`browse-${id}`}>
        <Sketch name={picture} size={26} />
        {title}
      </h3>
      {/* Every choice is in the page, so search engines find the startup pages behind the button too. */}
      <ul>
        {choices.map((choice, i) => {
          const inside = (
            <>
              {choice.code ? flags ? <Flag code={choice.code} /> : <i /> : null}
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
  const t = useMessages("boardHome").browse;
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
  const kindOf = (key: string, label: string, role: readonly WorkKind[]) => ({
    key,
    label,
    n: role.reduce((n, kind) => n + (facets?.role?.[kind] ?? 0), 0),
    patch: { role: [...role] },
  });
  const kinds = some([
    ...GROUP_NAMES.filter((group) => group !== "other").map((group) =>
      kindOf(group, words.kindOrGroup(group), kindsIn(group)),
    ),
    // "Engineering" is a group and a kind: listed once.
    ...WORK_KINDS.filter((kind) => kind === "other" || !(kind in KIND_GROUPS))
      .sort(byJobs(facets?.role ?? {}))
      .map((kind) => kindOf(kind, words.kind(kind), [kind])),
  ]);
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
      label: words.workplaceChoice(place),
      n: facets?.workplace[place] ?? 0,
      patch: { workplace: [place] },
    })),
    ...BOARD_LEVELS.map((level) => ({
      key: level,
      label: words.levelChoice(level),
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
        <section className="mt-18 max-sm:mt-12" aria-labelledby="browse">
          <h2 id="browse" className={H2}>
            {t.title}
          </h2>
          <p className="mt-2 max-w-[60ch] text-[16px] leading-[1.55] text-neutral-600">{t.lede}</p>
          {/* The four groups' looks, once for them all. */}
          <div
            ref={box}
            className="mt-5.5 grid grid-cols-2 items-start gap-4 *:overflow-hidden *:rounded-[20px] *:bg-white *:shadow-[0_0_0_1px_var(--hair,#e3e4ec)] *:data-[group=countries]:[--soft:var(--color-paint-coral-soft)] *:data-[group=kinds]:[--soft:var(--color-wash)] *:data-[group=startups]:[--soft:var(--color-paint-sky-soft)] *:data-[group=ways]:[--soft:var(--color-paint-iris-soft)] max-[901px]:grid-cols-1 [&_h3]:m-0 [&_h3]:flex [&_h3]:items-center [&_h3]:gap-2.75 [&_h3]:bg-(--soft) [&_h3]:px-6 [&_h3]:py-3 [&_h3]:font-title [&_h3]:text-[21px] [&_h3]:leading-[1.25] [&_h3]:font-normal [&_h3]:tracking-[-0.01em] [&_h3]:text-neutral-950 max-sm:[&_h3]:px-4.5 [&_li_:is(i,svg)]:size-4.5 [&_li_:is(i,svg)]:flex-none [&_li_:is(i,svg)]:rounded-full [&_li_:is(i,svg)]:shadow-[0_0_0_1px_rgb(20_24_50/0.1)] [&_li_small]:text-[13px] [&_li_small]:text-neutral-600 [&_li_small]:tabular-nums [&_li_span]:min-w-0 [&_li_span]:flex-1 [&_li>*]:flex [&_li>*]:min-h-9.5 [&_li>*]:w-full [&_li>*]:cursor-pointer [&_li>*]:items-center [&_li>*]:gap-2.5 [&_li>*]:rounded-xl [&_li>*]:px-3 [&_li>*]:py-1.5 [&_li>*]:text-left [&_li>*]:text-[14.5px] [&_li>*]:leading-[1.35] [&_li>*]:text-neutral-950 [&_li>*]:transition-[background-color] [&_li>*]:duration-150 max-sm:[&_li>*]:min-h-11 [&_li>:hover]:bg-page [&_section>p]:m-0 [&_section>p]:flex [&_section>p]:flex-wrap [&_section>p]:gap-x-5 [&_section>p]:gap-y-1 [&_section>p]:px-6 [&_section>p]:pt-1 [&_section>p]:pb-4.5 [&_section>p]:text-[14px] max-sm:[&_section>p]:px-4.5 max-sm:[&_section>p]:pt-0.5 max-sm:[&_section>p]:pb-3 [&_section>p>*]:cursor-pointer [&_section>p>*]:px-0 [&_section>p>*]:py-1 [&_section>p>*]:font-medium [&_section>p>*]:text-pen-700 max-sm:[&_section>p>*]:px-0 max-sm:[&_section>p>*]:py-2.5 [&_section>p>:hover]:underline [&_section>p>:hover]:underline-offset-3 [&_ul]:m-0 [&_ul]:grid [&_ul]:list-none [&_ul]:grid-cols-2 [&_ul]:gap-x-2 [&_ul]:gap-y-0 [&_ul]:px-3 [&_ul]:pt-3 [&_ul]:pb-1 max-sm:[&_ul]:grid-cols-1 max-sm:[&_ul]:px-1.5 max-sm:[&_ul]:pt-2 max-sm:[&_ul]:pb-0.5"
          >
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
      <section
        className="mt-16 border-t border-neutral-200 pt-9 pb-6 max-sm:mt-12"
        aria-labelledby="board-questions"
      >
        <h2 id="board-questions" className={H2}>
          {t.questions}
        </h2>
        <Questions
          items={Object.entries(t.faq).map(([key, { q, a }]) => ({
            key,
            q,
            a: fmt(a, { days: DAYS_SHOWN, count: FREE_JOB_MATCHES }),
          }))}
        />
      </section>
    </>
  );
}
