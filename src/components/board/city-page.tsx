"use client";

// One city: a photo, the companies hiring there (left), the city's jobs (middle), and the picked company or job
// on the right. Opened from the Map page's globe and city list.
import { useCallback, useEffect, useMemo, useState } from "react";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import type { CityPhoto } from "@/lib/geo/city-photos";
import { cn } from "@/lib/utils";
import s from "./board.module.css";
import g from "./pages.module.css";
import f from "./fixes.module.css";
import { ApplyWindow } from "./apply-window";
import { Side } from "./company-page";
import { JobPanel, type PanelTab } from "./job-panel";
import { JobSheet } from "./job-sheet";
import { BOARD_PATHS, useBoardHref } from "./links";
import { ListFind } from "./list-find";
import { Pages } from "./pages";
import { useNarrow } from "./sheet";
import { useFit } from "./use-fit";
import { useViewer } from "./use-viewer";
import { JobRow } from "./job-row";
import { Logo } from "./logo";
import { Rail } from "./rail";
import { SiteNav } from "./site-nav";
import { EMPTY_QUERY, type BoardResponse, type PlaceCity } from "./types";
import { useBoard } from "./use-board";
import { useCompany } from "./use-companies";
import { usePlaces } from "./use-places";
import { useBoardWords } from "./words";

type Hiring = NonNullable<BoardResponse["topCompanies"]>[number];

// So few jobs that the page should say where else to look right under them.
const FEW_JOBS = 8;
// Two jobs have nothing to filter, and no kind of work a city hires for "mostly".
const MOSTLY_FROM = 3;
const NEAR_KM = 300;
const NEAR_SHOWN = 6;

type Spot = { id: number; lat: number; lon: number };

function kmBetween(a: Spot, b: Spot): number {
  const rad = Math.PI / 180;
  const half = (x: number, y: number) => Math.sin(((y - x) * rad) / 2) ** 2;
  const h = half(a.lat, b.lat) + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * half(a.lon, b.lon);
  return 12_742 * Math.asin(Math.sqrt(h));
}

// Other cities with this search's jobs: those within a short trip, or else the ones with the most. Most jobs first.
export function otherCities(
  cities: readonly PlaceCity[],
  here: Spot,
): { near: boolean; cities: PlaceCity[] } {
  const others = cities.filter((city) => city.id !== here.id);
  const near = others.filter((city) => kmBetween(here, city) <= NEAR_KM);
  return near.length >= 2
    ? { near: true, cities: near.slice(0, NEAR_SHOWN) }
    : { near: false, cities: others.slice(0, NEAR_SHOWN) };
}

function OtherCities({
  found,
  q,
  fixture,
  wide = false,
}: {
  found: ReturnType<typeof otherCities>;
  q: string;
  fixture: boolean;
  wide?: boolean;
}) {
  const linkTo = useBoardHref();
  const { t: board, count } = useBoardWords();
  const t = useMessages("boardCity");
  if (!found.cities.length) return null;
  return (
    <section className={cn(s.card, s.side, g.elsewhere, wide && g.elsewhereWide)}>
      <h2 className={g.factH}>
        {q ? fmt(found.near ? t.nearFor : t.mostFor, { words: q }) : found.near ? t.near : t.most}
      </h2>
      <ul>
        {found.cities.map((city) => (
          <li key={city.id}>
            <a href={linkTo(`${BOARD_PATHS.map}/${city.slug}`, fixture, q ? { q } : {})}>
              {city.photo ? (
                // eslint-disable-next-line @next/next/no-img-element -- a small photo from Wikimedia Commons
                <img src={city.photo.small} alt="" width={52} height={52} loading="lazy" />
              ) : (
                <span className={g.noPhoto} aria-hidden>
                  {city.name[0]}
                </span>
              )}
              <span>
                <b>{city.name}</b>
                <small>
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

function CompanyCard({
  slug,
  fixture,
  cityName,
  onClear,
}: {
  slug: string;
  fixture: boolean;
  cityName: string;
  onClear: () => void;
}) {
  const linkTo = useBoardHref();
  const { t: board, count } = useBoardWords();
  const t = useMessages("boardCity");
  const company = useCompany(fixture, slug);
  if (!company || company === "missing") return null;
  return (
    <div className={s.rail}>
      <section className={cn(s.card, s.side, s.pickedCo)}>
        <div className={s.pickedTop}>
          <Logo company={company.name} src={company.logo} className={s.logoL} />
          <div>
            <h2 className={g.factH}>{company.name}</h2>
            <small>
              {count(t.inCountries, company.countries, {
                jobs: count(board.search.count, company.jobs),
              })}
            </small>
          </div>
          <button
            type="button"
            className={s.x}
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
          className={cn(s.btn, s.line, s.small, s.wideBtn)}
          href={linkTo(`${BOARD_PATHS.company}/${company.slug}`, fixture)}
        >
          {t.openCompany}
        </a>
      </section>
      <Side company={company} fixture={fixture} />
    </div>
  );
}

export function CityPage({
  name,
  where,
  at,
  photo,
  fixture = false,
  q = "",
}: {
  name: string;
  // The words that ask the board for this city ("Portland, ME").
  where: string;
  at: Spot;
  photo: CityPhoto | null;
  fixture?: boolean;
  // The job searched for on the map, kept on this page.
  q?: string;
}) {
  const linkTo = useBoardHref();
  const format = useFormat();
  const { t: board, n, count, countRich, pay, kindInText } = useBoardWords();
  const t = useMessages("boardCity");
  const c = useMessages("boardCompany");
  const { state, setQuery, open } = useBoard(null, fixture, {
    where: where.toLowerCase(),
    companies: true,
    q,
  });
  const [city, setCity] = useState<{ of: typeof state.data; hiring: Hiring[]; total: number }>({
    of: null,
    hiring: [],
    total: 0,
  });
  const hiring = city.hiring;
  const [tab, setTab] = useState<PanelTab>("job");
  const [applying, setApplying] = useState(false);
  const { data, openId, query } = state;
  const jobs = useMemo(() => data?.jobs ?? [], [data]);
  const narrow = useNarrow();
  const viewer = useViewer();
  const ids = useMemo(() => jobs.map((job) => job.id), [jobs]);
  const fit = useFit(ids, !!viewer.user && !fixture);
  const openJob = jobs.find((j) => j.id === openId) ?? null;
  const words = state.applied.q;
  // This city among all of them, with the same words: its week, its pay, and where else to look.
  const asked = useMemo(() => ({ ...EMPTY_QUERY, q: words }), [words]);
  const places = usePlaces(fixture ? null : asked).data;
  const here = places?.cities.find((each) => each.id === at.id) ?? null;
  const elsewhere = places ? otherCities(places.cities, at) : null;
  const picked = query.company;
  const pickedName = hiring.find((c) => c.slug === picked)?.name ?? "";

  // Keep the city's whole list of companies while one of them is picked.
  if (data && !query.company && city.of !== data)
    setCity({ of: data, hiring: data.topCompanies ?? [], total: data.total });

  // The open job stays in the address, so sign-in and checkout come back to it.
  const show = useCallback(
    (id: string | null) => {
      open(id);
      const url = new URL(window.location.href);
      if (id) url.searchParams.set("job", id);
      else url.searchParams.delete("job");
      window.history.replaceState(window.history.state, "", url);
    },
    [open],
  );
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("job");
    if (id) open(id);
  }, [open]);

  const panel = openJob ? (
    <JobPanel
      job={openJob}
      sample={false}
      fit={fit.fits.get(openJob.id) ?? null}
      tab={tab}
      onTab={setTab}
      onClose={() => show(null)}
      onApply={() => setApplying(true)}
      playing={false}
    />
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
    if (here?.pay)
      facts.push([
        c.usualPay,
        pay({
          min: here.pay.median,
          max: here.pay.median,
          currency: here.pay.currency,
          period: "year",
        }),
      ]);
  }
  const find = (next: string) => {
    show(null);
    void setQuery({ q: next, company: "" });
  };

  return (
    <div className={s.root}>
      <SiteNav active="map" fixture={fixture} />
      <main id="main" className={cn(s.wrap, f.touch)}>
        <nav className={cn(s.crumbs, g.crumb)} aria-label={c.breadcrumb}>
          <a href={linkTo(BOARD_PATHS.map, fixture, words ? { q: words } : {})}>{t.allCities}</a>
        </nav>

        <header className={cn(g.head, g.under, g.cityTop, photo && g.withPhoto)}>
          <div>
            <h1>
              {words
                ? fmt(t.h1For, {
                    title: `${words[0]!.toUpperCase()}${words.slice(1)}`,
                    city: name,
                  })
                : fmt(t.h1, { city: name })}
            </h1>
            <p>
              {here?.roles.length && total >= MOSTLY_FROM
                ? fmt(t.ledeMostly, {
                    city: name,
                    kinds: format.list(here.roles.map(kindInText)),
                  })
                : fmt(t.lede, { city: name })}
            </p>
            {facts.length ? (
              <dl className={cn(s.uStats, g.keyFacts)}>
                {facts.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            ) : none || state.failed ? null : (
              <div className={g.keyWait} />
            )}
          </div>
          {photo ? (
            <figure className={g.cityPhoto}>
              {/* eslint-disable-next-line @next/next/no-img-element -- from Wikimedia Commons, not our hosting */}
              <img src={photo.large} alt={name} width={960} height={540} loading="eager" />
              <figcaption>
                <a href={photo.page} target="_blank" rel="noreferrer">
                  {fmt(t.photo, { by: photo.by, licence: photo.licence })}
                </a>
              </figcaption>
            </figure>
          ) : null}
        </header>

        <div className={cn(s.cityBoard, openJob && !narrow && s.open, none && g.nobody)}>
          <aside
            className={cn(s.card, s.coSide, g.hiring)}
            aria-label={fmt(t.hiringIn, { city: name })}
            hidden={!!data && hiring.length === 0}
          >
            <h2 className={g.factH}>{t.who}</h2>
            {hiring.length === 1 ? null : (
              <button
                type="button"
                className={s.coPick}
                aria-pressed={!picked}
                onClick={() => pick("")}
              >
                <span className={s.pickName}>{t.every}</span>
                <b>{data ? n(city.total) : ""}</b>
              </button>
            )}
            {hiring.map((each) => (
              <button
                key={each.slug ?? each.name}
                type="button"
                className={s.coPick}
                aria-pressed={picked === each.slug}
                disabled={!each.slug}
                onClick={() => each.slug && pick(each.slug)}
              >
                <Logo company={each.name} src={each.logo} />
                <span className={s.pickName}>{each.name}</span>
                <b>{n(each.count)}</b>
              </button>
            ))}
          </aside>

          <div className={g.coMain}>
            <section id="board-list" aria-label={board.jobs.label} className={cn(s.card, s.list)}>
              <div className={cn(s.listH, g.coListH)}>
                <span className={s.count} aria-live="polite">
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
              {state.failed && !data ? <p className={s.empty}>{c.failed}</p> : null}
              {!data && !state.failed ? (
                <div className={s.skel} aria-hidden>
                  {[0, 1, 2, 3, 4].map((each) => (
                    <div key={each} className={s.skelRow}>
                      <i />
                      <div>
                        <i />
                        <i />
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
              <div style={{ opacity: state.loading ? 0.75 : 1, transition: "opacity .2s" }}>
                {jobs.length ? (
                  jobs.map((job) => (
                    <JobRow
                      key={job.id}
                      job={job}
                      fit={fit.fits.get(job.id)?.score ?? null}
                      selected={job.id === openId}
                      companyHref={
                        // On a phone the row is one target; the open job links to the company.
                        job.companySlug && !narrow
                          ? linkTo(`${BOARD_PATHS.company}/${job.companySlug}`, fixture)
                          : undefined
                      }
                      compact={!!openJob && !narrow}
                      onOpen={() => {
                        setTab("job");
                        show(job.id);
                      }}
                    />
                  ))
                ) : data ? (
                  <div className={s.empty}>
                    <b>{words ? fmt(t.noneWords, { words }) : t.none}</b>
                    <span>{words ? fmt(t.noneWordsNote, { city: name }) : t.noneNote}</span>
                    <div className={cn(s.ctaRow, g.noneActs)}>
                      {words ? (
                        <button
                          type="button"
                          className={cn(s.btn, s.fern, s.small)}
                          onClick={() => find("")}
                        >
                          {fmt(t.seeAll, { city: name })}
                        </button>
                      ) : null}
                      <a
                        className={cn(s.btn, s.line, s.small)}
                        href={linkTo(BOARD_PATHS.jobs, fixture, words ? { q: words } : {})}
                      >
                        {words ? t.everywhere : c.browse}
                      </a>
                    </div>
                  </div>
                ) : null}
              </div>
              {data && data.pages > 1 ? (
                <Pages
                  page={data.page}
                  pages={data.pages}
                  onTurn={(page) => {
                    show(null);
                    document.getElementById("board-list")?.scrollIntoView({ block: "start" });
                    void setQuery({ page });
                  }}
                />
              ) : data && data.total >= MOSTLY_FROM ? (
                <a
                  className={g.listEnd}
                  href={linkTo(BOARD_PATHS.jobs, fixture, {
                    where: where.toLowerCase(),
                    ...(words ? { q: words } : {}),
                  })}
                >
                  {t.filter}
                </a>
              ) : null}
            </section>
            {elsewhere && (few || narrow) ? (
              <OtherCities found={elsewhere} q={words} fixture={fixture} wide />
            ) : null}
          </div>

          {panel && !narrow ? (
            panel
          ) : picked ? (
            <CompanyCard
              key={picked}
              slug={picked}
              fixture={fixture}
              cityName={name}
              onClear={() => pick("")}
            />
          ) : none ? null : (
            <Rail
              data={data}
              one={data?.total === 1}
              companyHref={(company) => linkTo(`${BOARD_PATHS.company}/${company}`, fixture)}
              hiring={false}
              more={
                elsewhere && !few && !narrow ? (
                  <OtherCities found={elsewhere} q={words} fixture={fixture} />
                ) : null
              }
            />
          )}
        </div>
      </main>
      {narrow ? (
        <JobSheet
          open={!!openJob}
          onClose={() => show(null)}
          title={openJob?.title ?? board.jobs.job}
        >
          {panel}
        </JobSheet>
      ) : null}
      {applying && openJob ? (
        <ApplyWindow job={openJob} onClose={() => setApplying(false)} />
      ) : null}
    </div>
  );
}
