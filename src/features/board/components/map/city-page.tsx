"use client";

// One city: a photo, the companies hiring there (left), the city's jobs (middle), and the picked company or job
// on the right. Opened from the Map page's globe and city list.
import { useEffect, useMemo, useState, type ComponentProps } from "react";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import type { CityPhoto } from "@/features/jobs/lib/geo/city-photos";
import { LateImage } from "@/components/ui/late-image";
import { Lazy, lazyComponent, whenUsed } from "@/components/ui/lazy";
import { cn } from "@/lib/utils";
import { JobSheet, LazyJobPanel } from "../job/job-sheet";
import { BOARD_PATHS, useBoardHref } from "../ui/links";
import { ListFind } from "../search/list-find";
import { Pages } from "../search/pages";
import { useNarrow } from "../ui/sheet";
import { useFit } from "../search/use-fit";
import { ListWaiting } from "../ui/waiting";
import { useViewer } from "../search/use-viewer";
import { PageLock } from "../search/page-lock";
import { JOB_ROWS, JobRow } from "../job/job-row";
import { Logo } from "../ui/logo";
import { Rail } from "../search/rail";
import { SiteNav } from "../ui/site-nav";
import type { BoardResponse } from "../data/types";
import { useAddress, useBoard } from "../search/use-board";
import { useOpenJob } from "../job/use-open-job";
import { useCompany } from "../companies/use-companies";
import { citiesAround, type Spot } from "@/features/board/lib/near";
import { useCitiesAround } from "./use-places";
import { photoAt } from "./map-files";
import { useBoardWords } from "../ui/words";
import { btn, H1, CARD, LIST_CARD, PAGE, BackLink, Facts, EmptyState } from "../ui/ui";

type Hiring = NonNullable<BoardResponse["topCompanies"]>[number];

// So few jobs that the page should say where else to look right under them.
const FEW_JOBS = 8;
// Two jobs have nothing to filter, and no kind of work a city hires for "mostly".
const MOSTLY_FROM = 3;
function OtherCities({
  found,
  q,
  wide = false,
}: {
  found: ReturnType<typeof citiesAround>;
  q: string;
  wide?: boolean;
}) {
  const linkTo = useBoardHref();
  const { t: board, count } = useBoardWords();
  const t = useMessages("boardCity");
  if (!found.cities.length) return null;
  return (
    <section className={cn(CARD, wide && "[&_ul]:grid-cols-2 max-sm:[&_ul]:grid-cols-1")}>
      <h2 className="text-[15.5px] leading-[1.4] font-semibold">
        {q ? fmt(found.near ? t.nearFor : t.mostFor, { words: q }) : found.near ? t.near : t.most}
      </h2>
      <ul className="-mx-2 mt-2.5 -mb-2 grid gap-0.5">
        {found.cities.map((city) => (
          <li key={city.id}>
            <a
              className="flex min-h-13 items-center gap-3 rounded-xl px-2 py-1.5 text-neutral-950 transition-[background-color] duration-150 hover:bg-pen-50"
              href={linkTo(`${BOARD_PATHS.map}/${city.slug}`, q ? { q } : {})}
            >
              {city.photo ? (
                <span className="size-11 flex-none overflow-hidden rounded-[10px] bg-pen-100">
                  <LateImage
                    className="size-full object-cover"
                    src={photoAt(city.photo, "listSoft")}
                    sharp={photoAt(city.photo, "list")}
                    alt=""
                  />
                </span>
              ) : (
                <span
                  className="grid size-11 flex-none place-items-center rounded-[10px] bg-pen-50 object-cover font-title text-[20px] text-pen-700 last:grid last:min-w-0"
                  aria-hidden
                >
                  {city.name[0]}
                </span>
              )}
              <span className="last:grid last:min-w-0">
                <b className="text-[14.5px] leading-[1.35] font-semibold">{city.name}</b>
                <small className="text-[13px] leading-[1.45] text-neutral-600">
                  {fmt(t.at, {
                    jobs: count(board.search.count, city.jobs),
                    companies: count(t.companies, city.companies),
                  })}
                </small>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

const side = lazyComponent(() => import("../companies/company-page").then((m) => m.Side));

function CompanyCard({
  slug,
  cityName,
  onClear,
}: {
  slug: string;
  cityName: string;
  onClear: () => void;
}) {
  const linkTo = useBoardHref();
  const { t: board, count } = useBoardWords();
  const t = useMessages("boardCity");
  const company = useCompany(slug);
  if (!company || typeof company === "string") return null;
  return (
    <div className="flex flex-col gap-4 max-wide:hidden">
      <section className="flex flex-col gap-4 rounded-2xl bg-white p-5.5 shadow-line [&_small]:text-[12.5px] [&_small]:text-soft">
        <div className="flex items-center gap-3.5 [&>div]:min-w-0 [&>div]:flex-1">
          <Logo
            company={company.name}
            src={company.logo}
            className="size-12 rounded-xl [&_img]:size-8.5"
          />
          <div>
            <h2 className="text-[15.5px] leading-[1.4] font-semibold">{company.name}</h2>
            <small>
              {count(t.inCountries, company.countries, {
                jobs: count(board.search.count, company.jobs),
              })}
            </small>
          </div>
          <button
            type="button"
            className="ml-auto grid size-7.5 flex-none cursor-pointer place-items-center rounded-lg text-soft hover:bg-[#eef0f7] hover:text-neutral-950"
            aria-label={fmt(t.showEvery, { city: cityName })}
            onClick={onClear}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
              <path
                d="M2 2l8 8M10 2l-8 8"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
        <a
          className={btn("light", "md", "w-full")}
          href={linkTo(`${BOARD_PATHS.company}/${company.slug}`)}
        >
          {t.openCompany}
        </a>
      </section>
      <Lazy loader={side} wanted props={{ company }} />
    </div>
  );
}

// A city's page keeps the search it was opened with (?q=), which its static file can't know.
const wordsOf = () => (new URLSearchParams(window.location.search).get("q") ?? "").slice(0, 100);

export function CityFromAddress(props: Omit<ComponentProps<typeof CityPage>, "q">) {
  const q = useAddress(wordsOf) ?? "";
  return <CityPage key={q} {...props} q={q} />;
}

function CityPage({
  name,
  where,
  at,
  photo,
  q = "",
}: {
  name: string;
  // The words that ask the board for this city ("Portland, ME").
  where: string;
  at: Spot;
  photo: CityPhoto | null;
  // The job searched for on the map, kept on this page.
  q?: string;
}) {
  const linkTo = useBoardHref();
  const format = useFormat();
  const { t: board, n, count, countRich, yearly, kindInText } = useBoardWords();
  const t = useMessages("boardCity");
  const c = useMessages("boardCompany");
  const boardState = useBoard(null, {
    where: where.toLowerCase(),
    companies: true,
    q,
  });
  const { state, setQuery } = boardState;
  const { openJob, show } = useOpenJob(boardState);
  const [used, setUsed] = useState(false);
  useEffect(() => whenUsed(() => setUsed(true)), []);
  const [city, setCity] = useState<{ of: typeof state.data; hiring: Hiring[]; total: number }>({
    of: null,
    hiring: [],
    total: 0,
  });
  const hiring = city.hiring;
  const { data, openId, query } = state;
  const jobs = useMemo(() => data?.jobs ?? [], [data]);
  const narrow = useNarrow();
  const viewer = useViewer();
  const ids = useMemo(() => jobs.map((job) => job.id), [jobs]);
  const fit = useFit(data || !state.loading ? ids : null, viewer.user?.id ?? null);
  const words = state.applied.q;
  // This city among all of them, with the same words: its week, its pay, and where else to look.
  const cities = useCitiesAround(where, words);
  const here = cities?.find((each) => each.id === at.id) ?? null;
  const elsewhere = cities ? citiesAround(cities, at) : null;
  const picked = query.company;
  const pickedName = hiring.find((c) => c.slug === picked)?.name ?? "";

  // Keep the city's whole list of companies while one of them is picked.
  if (data && !state.loading && !query.company && city.of !== data)
    setCity({ of: data, hiring: data.topCompanies ?? [], total: data.total });

  const panel = openJob ? (
    <LazyJobPanel job={openJob} fit={fit.fits.get(openJob.id) ?? null} onClose={() => show(null)} />
  ) : null;

  const pick = (key: string) => {
    show(null);
    void setQuery({ company: key === picked ? "" : key, page: 1 });
  };

  const total = picked ? city.total : (data?.total ?? 0);
  const few = !!data && data.total <= FEW_JOBS;
  const none = !!data && total === 0;
  const facts: [string, string][] = [];
  if (total) {
    facts.push([count(c.openJobs, total), n(total)]);
    if (hiring.length)
      facts.push([
        count(t.companyWord, hiring.length),
        hiring.length >= 60 ? "60+" : n(hiring.length),
      ]);
    if (here?.week) facts.push([board.panel.newWeek, n(here.week)]);
    if (here?.pay) facts.push([c.usualPay, yearly(here.pay.median, here.pay.currency)]);
  }
  const find = (next: string) => {
    show(null);
    void setQuery({ q: next, company: "" });
  };

  return (
    <div className="board">
      <SiteNav active="map" />
      <main id="main" className={PAGE}>
        <BackLink label={c.breadcrumb} href={linkTo(BOARD_PATHS.map, words ? { q: words } : {})}>
          {t.allCities}
        </BackLink>

        <header
          className={cn(
            "grid items-start gap-10 pb-7 max-sm:grid-cols-1 max-sm:gap-4.5 max-sm:px-0 max-sm:pb-4.5 [&_p_b]:font-semibold [&_p_b]:text-neutral-950 [&_p_b]:tabular-nums",
            photo &&
              "grid-cols-[minmax(0,1fr)_minmax(0,480px)] max-sm:grid-cols-1 max-sm:gap-4.5 max-sm:pb-4.5 sm:max-wide:grid-cols-[minmax(0,1fr)_minmax(0,340px)]",
          )}
        >
          <div>
            <h1 className={H1}>
              {words
                ? fmt(t.h1For, {
                    title: `${words[0]!.toUpperCase()}${words.slice(1)}`,
                    city: name,
                  })
                : fmt(t.h1, { city: name })}
            </h1>
            <p className="mt-2 max-w-[54ch] text-[16px] leading-[1.55] text-pretty text-neutral-600 max-sm:text-[15.5px]">
              {here?.roles.length && total >= MOSTLY_FROM
                ? fmt(t.ledeMostly, {
                    city: name,
                    kinds: format.list(here.roles.map(kindInText)),
                  })
                : fmt(t.lede, { city: name })}
            </p>
            {facts.length ? (
              <Facts items={facts} />
            ) : none || state.failed ? null : (
              <div className="h-20.5" />
            )}
          </div>
          {photo ? (
            <figure className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- already at its size */}
              <img
                className="block h-50 w-full rounded-2xl bg-pen-100 object-cover max-sm:h-34"
                src={photoAt(photo, used ? "wide" : "wideSoft")}
                alt={name}
                width={960}
                height={540}
                loading="eager"
              />
              <figcaption className="absolute right-2 bottom-2 max-w-[calc(100%_-_16px)] truncate rounded-full bg-white px-2.25 py-0.5 text-[12px] text-neutral-600">
                <a
                  className="hover:text-neutral-950 hover:underline"
                  href={photo.page}
                  target="_blank"
                  rel="noreferrer"
                >
                  {fmt(t.photo, { by: photo.by, licence: photo.licence })}
                </a>
              </figcaption>
            </figure>
          ) : null}
        </header>

        <div
          className={cn(
            "b-city-board grid grid-cols-[250px_minmax(0,1fr)_330px] items-start gap-6 pb-24 max-wide:gap-3 max-[1081px]:grid-cols-1",
            openJob &&
              !narrow &&
              "b-open grid-cols-[minmax(0,1fr)_540px] max-[1081px]:grid-cols-1 min-[1280px]:grid-cols-[250px_minmax(0,1fr)_clamp(480px,39vw,600px)]",
            none && "grid-cols-1 max-[1081px]:grid-cols-1",
          )}
        >
          <aside
            className="sticky top-21 max-h-[calc(100dvh_-_104px)] overflow-y-auto rounded-2xl bg-white px-2.5 pt-4.5 pb-2.5 shadow-line max-[1280px]:in-[.b-city-board.b-open]:hidden max-wide:-mx-5 max-wide:my-0 max-wide:flex max-wide:max-h-none max-wide:[scrollbar-width:none] max-wide:gap-2 max-wide:overflow-x-auto max-wide:rounded-none max-wide:bg-transparent max-wide:px-5 max-wide:py-0.5 max-wide:shadow-none max-[1081px]:static max-sm:-mx-4 max-sm:my-0 max-sm:px-4 max-sm:py-0.5 [&_.b-logo]:size-6.5 [&_.b-logo]:rounded-[7px] [&_.b-logo_img]:size-4.75 [&_h2]:px-2.5 [&_h2]:pt-0 [&_h2]:pb-2.5 max-wide:[&_h2]:hidden [&[hidden]]:hidden"
            aria-label={fmt(t.hiringIn, { city: name })}
            hidden={!!data && hiring.length === 0}
          >
            <h2 className="text-[15.5px] leading-[1.4] font-semibold">{t.who}</h2>
            {hiring.length === 1 ? null : (
              <button
                type="button"
                className="b-co-pick flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left text-[14px] text-neutral-950 transition-[background-color] duration-150 hover:bg-pen-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-pen-500 aria-pressed:bg-pen-100 max-wide:min-h-11 max-wide:w-auto max-wide:max-w-55 max-wide:flex-none max-wide:rounded-full max-wide:py-0 max-wide:pr-3.5 max-wide:pl-2.5 max-wide:shadow-[inset_0_0_0_1px_var(--color-neutral-200)] max-wide:aria-pressed:bg-neutral-950 max-wide:aria-pressed:text-white max-wide:aria-pressed:shadow-none"
                aria-pressed={!picked}
                onClick={() => pick("")}
              >
                <span className="min-w-0 flex-1 truncate">{t.every}</span>
                <b
                  className={
                    'text-[13px] font-medium text-neutral-600 tabular-nums max-wide:in-[.b-co-pick[aria-pressed="true"]]:text-neutral-300'
                  }
                >
                  {data ? n(city.total) : ""}
                </b>
              </button>
            )}
            {hiring.map((each) => (
              <button
                key={each.slug ?? each.name}
                type="button"
                className="b-co-pick flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left text-[14px] text-neutral-950 transition-[background-color] duration-150 hover:bg-pen-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-pen-500 aria-pressed:bg-pen-100 max-wide:min-h-11 max-wide:w-auto max-wide:max-w-55 max-wide:flex-none max-wide:rounded-full max-wide:py-0 max-wide:pr-3.5 max-wide:pl-2.5 max-wide:shadow-[inset_0_0_0_1px_var(--color-neutral-200)] max-wide:aria-pressed:bg-neutral-950 max-wide:aria-pressed:text-white max-wide:aria-pressed:shadow-none [&_b]:text-[13px] [&_b]:font-medium [&_b]:text-neutral-600 [&_b]:tabular-nums max-wide:aria-pressed:[&_b]:text-neutral-300"
                aria-pressed={picked === each.slug}
                disabled={!each.slug}
                onClick={() => each.slug && pick(each.slug)}
              >
                <Logo company={each.name} src={each.logo} />
                <span className="min-w-0 flex-1 truncate">{each.name}</span>
                <b>{n(each.count)}</b>
              </button>
            ))}
          </aside>

          <div className="grid min-w-0 gap-4">
            <section
              id="board-list"
              aria-label={board.jobs.label}
              className={cn(LIST_CARD, JOB_ROWS)}
            >
              <div className="flex min-h-15 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-rule py-3 pr-4 pl-5 text-[14.5px] text-neutral-600 max-sm:min-h-0 max-sm:flex-wrap max-sm:px-(--edge) max-sm:py-2.5 [&_b]:font-semibold [&_b]:text-neutral-950 [&_b]:tabular-nums">
                <span
                  className="mr-auto text-[14.5px] whitespace-nowrap sm:in-[.b-board:not(.b-co-board)]:text-[13.5px]"
                  aria-live="polite"
                >
                  {data
                    ? pickedName
                      ? countRich(t.countAt, data.total, {}, { company: pickedName })
                      : countRich(t.count, data.total)
                    : null}
                </span>
                {few && !words ? null : (
                  <ListFind
                    label={fmt(t.findLabel, { city: name })}
                    applied={words}
                    onFind={find}
                  />
                )}
              </div>
              {state.failed && !data ? (
                <EmptyState alert>{state.refused ?? c.failed}</EmptyState>
              ) : null}
              {!data && !state.failed ? <ListWaiting label={board.jobs.loading} rows={5} /> : null}
              <div style={{ opacity: state.loading ? 0.75 : 1, transition: "opacity .2s" }}>
                {boardState.locked ? (
                  <PageLock
                    door={boardState.locked}
                    jobs={jobs}
                    total={data?.total ?? 0}
                    signedIn={!!viewer.user}
                    compact={!!openJob && !narrow}
                  />
                ) : jobs.length ? (
                  jobs.map((job) => (
                    <JobRow
                      key={job.id}
                      job={job}
                      fit={fit.fits.get(job.id)?.score ?? null}
                      selected={job.id === openId}
                      companyHref={
                        // On a phone the row is one target; the open job links to the company.
                        job.companySlug && !narrow
                          ? linkTo(`${BOARD_PATHS.company}/${job.companySlug}`)
                          : undefined
                      }
                      compact={!!openJob && !narrow}
                      onOpen={show}
                    />
                  ))
                ) : data ? (
                  <EmptyState title={words ? fmt(t.noneWords, { words }) : t.none}>
                    <span>{words ? fmt(t.noneWordsNote, { city: name }) : t.noneNote}</span>
                    <div className="mt-2 flex flex-wrap justify-center gap-2.5">
                      {words ? (
                        <button
                          type="button"
                          className={btn("ink", "md", "mt-3 max-sm:h-11")}
                          onClick={() => find("")}
                        >
                          {fmt(t.seeAll, { city: name })}
                        </button>
                      ) : null}
                      <a
                        className={btn("light", "md", "mt-3 max-sm:h-11")}
                        href={linkTo(BOARD_PATHS.jobs, words ? { q: words } : {})}
                      >
                        {words ? t.everywhere : c.browse}
                      </a>
                    </div>
                  </EmptyState>
                ) : null}
              </div>
              {data && data.pages > 1 ? (
                <Pages
                  page={boardState.page}
                  pages={data.pages}
                  onNear={boardState.near}
                  onTurn={(page) => {
                    show(null);
                    document.getElementById("board-list")?.scrollIntoView({ block: "start" });
                    void boardState.turn(page);
                  }}
                />
              ) : data && data.total >= MOSTLY_FROM ? (
                <a
                  className="block border-t border-rule px-5 py-3.75 text-[14px] font-medium text-pen-700 hover:bg-pen-50 max-sm:px-4 max-sm:py-3.75"
                  href={linkTo(BOARD_PATHS.jobs, {
                    where: where.toLowerCase(),
                    ...(words ? { q: words } : {}),
                  })}
                >
                  {t.filter}
                </a>
              ) : null}
            </section>
            {elsewhere && (few || narrow) ? <OtherCities found={elsewhere} q={words} wide /> : null}
          </div>

          {panel && !narrow ? (
            panel
          ) : picked ? (
            <CompanyCard key={picked} slug={picked} cityName={name} onClear={() => pick("")} />
          ) : none ? null : (
            <Rail
              data={data}
              one={data?.total === 1}
              companyHref={(company) => linkTo(`${BOARD_PATHS.company}/${company}`)}
              hiring={false}
              more={
                elsewhere && !few && !narrow ? <OtherCities found={elsewhere} q={words} /> : null
              }
            />
          )}
        </div>
      </main>
      <JobSheet job={openJob} onClose={() => show(null)}>
        {panel}
      </JobSheet>
    </div>
  );
}
