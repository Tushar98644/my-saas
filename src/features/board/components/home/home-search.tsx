"use client";

import { useState } from "react";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import { Drawing } from "../ui/drawing";
import { CLEAR_FILTERS } from "../search/filter-chips";
import { FilterSide } from "../search/filters";
import { FilterSheet } from "../ui/sheet";
import { startTour } from "../tour/tour";
import { BADGE } from "../ui/ui";
import type { Home } from "./use-home";
import { useBoardWords, type BoardWords } from "../ui/words";

// The popular searches under the search bar: the words searched (most job titles are English) and the name shown.
const QUICK = [
  ["engineer", "software engineer"],
  ["nurse", "nurse"],
  ["analyst", "data analyst"],
  ["driver", "driver"],
  ["accountant", "accountant"],
  ["electrician", "electrician"],
] as const;

const cap = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1);

// The heading for a search: "Nurse jobs in Berlin", "Remote jobs", or plain "Jobs" when only filters are on.
function searchTitle(t: BoardWords["t"]["jobs"]["found"], q: string, where: string): string {
  const remote = /^remote$/i.test(where);
  const place = remote ? "" : cap(where);
  const title = cap(q);
  if (q && place) return fmt(t.titlePlace, { title, place });
  if (q) return fmt(remote ? t.titleRemote : t.title, { title });
  if (remote) return t.remote;
  return place ? fmt(t.place, { place }) : t.all;
}

const PANEL =
  "max-wide:my-2 max-wide:rounded-[22px] max-wide:bg-[#f4f6fd] max-wide:shadow-[inset_0_0_0_1px_#e6ebf7] max-sm:bg-transparent max-sm:shadow-none";
const INK = "[&_b]:font-semibold [&_b]:text-neutral-950 [&_b]:tabular-nums";

// What a search found, beside the box on a wide screen.
function Found({ home }: { home: Home }) {
  const { t: words, n, countRich } = useBoardWords();
  const t = words.jobs;
  const { data, failed, applied } = home.state;
  const { total } = home;
  return (
    <div
      className={cn(
        PANEL,
        "max-wide:pt-4.5 max-wide:pb-1.5 max-sm:mt-1 max-sm:mb-0.5 max-sm:flex max-sm:items-baseline max-sm:justify-between max-sm:gap-3 max-sm:px-3.5 max-sm:py-2.5 max-sm:text-left wide:text-left",
      )}
    >
      <h1 className="font-title text-[30px] leading-[1.05] font-normal tracking-[-0.01em] text-balance max-sm:text-[22px] wide:text-[28px] wide:leading-[1.08]">
        {searchTitle(t.found, home.searched, applied.where.trim())}
      </h1>
      <p
        className={cn(
          INK,
          "mt-1 text-[14.5px] text-neutral-600 max-sm:mt-0 max-sm:text-[13px] max-sm:whitespace-nowrap wide:mt-0.5 wide:text-[14px]",
        )}
        aria-live="polite"
      >
        {failed
          ? null
          : !data
            ? words.search.searching
            : data.newToday && data.newToday <= total
              ? countRich(t.openNew, total, {}, { fresh: n(data.newToday) })
              : countRich(t.open, total)}
      </p>
    </div>
  );
}

// The first visit's headline, with a drawing on each side.
function Welcome({ home }: { home: Home }) {
  const { t: words, n, rich } = useBoardWords();
  const t = words.jobs;
  const { data } = home.state;
  const drawing =
    // One picture holds both sides, so the page asks for one.
    "pointer-events-none absolute top-1/2 aspect-300/344 h-auto w-37.5 object-cover -translate-y-1/2 max-[1061px]:hidden";
  return (
    <div
      className={cn(
        PANEL,
        "relative max-wide:px-6 max-wide:pt-8 max-wide:pb-9 max-sm:px-2 max-sm:pt-4.5 max-sm:pb-3.5",
      )}
    >
      <h1 className="font-title text-[length:clamp(40px,3.9vw,54px)] leading-none font-normal tracking-[-0.015em] text-balance max-sm:text-[length:clamp(30px,9.6vw,42px)] max-sm:tracking-[-0.025em]">
        {t.h1}
        <span className="block text-[#6b7280]"> {t.h1Sub}</span>
      </h1>
      <p
        className={cn(
          INK,
          "mx-auto mt-4 max-w-175 text-[16.5px] leading-[1.55] text-balance text-neutral-600",
        )}
      >
        {data ? rich(t.lede, { count: n(home.total) }) : t.ledeWait}{" "}
        {data ? (
          <em className="font-medium text-neutral-950 not-italic">
            {fmt(t.newToday, { count: n(data.newToday) })}
          </em>
        ) : null}
      </p>
      <button
        type="button"
        className="mt-1 inline-flex min-h-10 cursor-pointer items-center px-2 text-[14.5px] font-medium text-pen-600 sm:hidden"
        onClick={startTour}
      >
        {t.tour}
      </button>
      <Drawing
        name="jobs-sides"
        width={300}
        height={344}
        className={cn(drawing, "left-0 object-left")}
      />
      <Drawing
        name="jobs-sides"
        width={300}
        height={344}
        className={cn(drawing, "right-0 object-right")}
      />
    </div>
  );
}

function Field({
  id,
  label,
  hint,
  value,
  onType,
  className,
}: {
  id: "q" | "where";
  label: string;
  hint: string;
  value: string;
  onType: (value: string) => void;
  className: string;
}) {
  return (
    <label
      className={cn(
        "b-field flex h-15 cursor-text flex-col justify-center gap-px rounded-full px-5.5 transition-colors duration-150 hover:bg-[#f4f6fb] max-wide:h-13.5 max-sm:h-11.5 max-sm:bg-[#f4f6fb] max-sm:px-3",
        className,
      )}
    >
      <span className="text-[12.5px] font-semibold max-sm:sr-only">{label}</span>
      <input
        className="w-full text-[15.5px] text-ellipsis outline-none placeholder:text-soft focus-visible:outline-none max-sm:text-[16px]"
        id={`board-${id}`}
        name={id}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        value={value}
        onChange={(e) => onType(e.target.value)}
        placeholder={hint}
      />
    </label>
  );
}

// The top of the home page: the headline, or what a search found, and the search box.
export function HomeSearch({ home }: { home: Home }) {
  const words = useBoardWords();
  const t = words.t.search;
  const { filtered, viewer, search, draft, chips } = home;
  const { query, data } = home.state;
  const [filtersOpen, setFiltersOpen] = useState(false);
  const go = (patch: { q: string; where?: string }) => {
    home.open.openOne(null);
    home.fit.setAsk(false);
    void search(patch);
  };
  return (
    <>
      <section
        className={cn(
          "text-center max-wide:contents",
          filtered
            ? "wide:grid wide:grid-cols-[minmax(0,1fr)_minmax(0,720px)] wide:items-center wide:gap-7 wide:pb-4.5"
            : viewer.user
              ? "wide:pb-4.5"
              : "wide:py-9",
        )}
      >
        {filtered ? (
          <Found home={home} />
        ) : viewer.user ? (
          <h1 className="sr-only">{words.t.jobs.label}</h1>
        ) : (
          <Welcome home={home} />
        )}
        <div
          className={cn(
            "max-wide:sticky max-wide:top-(--navH) max-wide:z-30 max-wide:-mx-10 max-wide:bg-page max-wide:px-10 max-wide:pb-3 max-sm:-mx-3 max-sm:px-3 max-sm:pt-1.5 max-sm:pb-2",
            viewer.user && !filtered ? "sm:pt-2.5" : "sm:pt-7.5",
          )}
        >
          <form
            id="board-search-form"
            role="search"
            className={cn(
              "mx-auto flex max-w-215 items-center rounded-full bg-white py-2 pr-2 pl-3 text-left shadow-[0_0_0_1px_#e2e2e2,0_2px_6px_rgb(0_0_0/0.04),0_16px_40px_-20px_rgb(0_0_0/0.18)] max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-1.25 max-sm:rounded-[26px] max-sm:p-1.25",
              filtered && "wide:max-w-none wide:py-1.25 wide:pr-1.25 wide:pl-2",
            )}
            onSubmit={(e) => {
              e.preventDefault();
              go({ q: query.q, where: query.where });
              (document.activeElement as HTMLElement | null)?.blur();
            }}
          >
            <Field
              id="q"
              label={t.what}
              hint={t.whatHint}
              value={query.q}
              onType={(q) => draft({ q })}
              className={cn("flex-1", filtered && "wide:h-11.5")}
            />
            <span
              className="h-8 w-px flex-none bg-neutral-200 max-sm:hidden [&:has(+_.b-field:hover)]:opacity-0 [.b-field:hover+&]:opacity-0"
              aria-hidden
            />
            <Field
              id="where"
              label={t.where}
              hint={t.whereHint}
              value={query.where}
              onType={(where) => draft({ where })}
              className={cn(
                "flex-[0_0_300px] max-wide:basis-50 max-sm:row-start-2",
                filtered && "wide:h-11.5 wide:basis-57.5",
              )}
            />
            <button
              type="button"
              className="mr-1.5 ml-0.5 inline-flex h-13.5 flex-none cursor-pointer items-center gap-2 rounded-full bg-white px-4 text-[15px] font-medium shadow-[inset_0_0_0_1px_var(--color-neutral-200)] hover:shadow-[inset_0_0_0_1px_#c9c9c9] max-sm:row-start-2 max-sm:m-0 max-sm:h-11.5 max-sm:justify-center max-sm:px-3.5 wide:hidden"
              aria-haspopup="dialog"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen(true)}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
                <path
                  d="M2 4h12M4 8h8M6.5 12h3"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
              {words.t.filters.title}
              {chips.length ? <span className={BADGE}>{chips.length}</span> : null}
            </button>
            <button
              id="board-search"
              type="submit"
              className={cn(
                "inline-flex h-15 flex-none cursor-pointer items-center gap-2.25 rounded-full bg-neutral-950 pr-7 pl-6 text-[15.5px] font-medium text-white transition-[background-color,scale] duration-150 hover:bg-neutral-800 active:scale-[0.98] max-wide:h-13.5 max-sm:col-start-2 max-sm:row-start-1 max-sm:h-11.5 max-sm:justify-center max-sm:px-3.5 max-sm:text-[15px]",
                filtered && "wide:h-11.5",
              )}
            >
              <svg width="17" height="17" viewBox="0 0 19 19" aria-hidden>
                <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" />
                <path
                  d="M12.5 12.5L17 17"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              {t.submit}
            </button>
          </form>
          {filtered || viewer.user ? null : (
            <div className="flex flex-wrap items-center justify-center gap-x-1 gap-y-1.5 text-[14px] text-soft max-wide:pt-1 max-wide:pb-6 max-sm:hidden sm:mt-4.5">
              <span className="mr-1.5">{t.popular}</span>
              {QUICK.map(([key, q]) => (
                <button
                  className="cursor-pointer rounded-full px-2.75 py-1 text-neutral-600 transition-colors duration-150 hover:bg-[#eaecf5] hover:text-neutral-950"
                  key={key}
                  type="button"
                  onClick={() => go({ q })}
                >
                  {t.quick[key]}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
      <FilterSheet
        open={filtersOpen && home.narrow}
        onClose={() => setFiltersOpen(false)}
        onClear={chips.length ? () => void search(CLEAR_FILTERS) : null}
        show={data ? words.count(words.t.jobs.show, home.total) : words.t.jobs.showAny}
      >
        <FilterSide
          inSheet
          query={query}
          facets={data?.facets ?? null}
          onChange={(patch) => void search(patch)}
        />
      </FilterSheet>
    </>
  );
}
