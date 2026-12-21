"use client";

import { fmt } from "@/i18n/fmt";
import { moneyText } from "./format";
import { Logo } from "./logo";
import { BOARD_PATHS, useBoardHref } from "./site-nav";
import type { BoardQuery, PlaceCity } from "./types";
import { useCityJobs } from "./use-places";
import { useBoardMap, useBoardWords } from "./words";
import { btn } from "./ui";

const COMPANIES = 8;
const NEWEST = 5;
const NEAR_KM = 120;
const RAD = Math.PI / 180;

const yearly = (pay: NonNullable<PlaceCity["pay"]>) =>
  moneyText({ ...pay, min: pay.median, max: pay.median });

// Straight-line distance, near enough for "nearby".
function km(a: PlaceCity, b: PlaceCity): number {
  const x = (b.lon - a.lon) * Math.cos(((a.lat + b.lat) / 2) * RAD);
  return Math.hypot(x, b.lat - a.lat) * 111;
}

// The picked city beside the map: what its jobs are like, who is hiring, the newest jobs and the cities near it.
export function CityPeek({
  city,
  cities,
  query,
  fixture,
  onPick,
}: {
  city: PlaceCity;
  cities: readonly PlaceCity[];
  query: BoardQuery;
  fixture: boolean;
  onPick: (id: number) => void;
}) {
  const linkTo = useBoardHref();
  const words = useBoardWords();
  const { n: num } = words;
  const t = useBoardMap();
  const data = useCityJobs(city.where, query);
  const companies = data?.topCompanies ?? [];
  const href = (params: Record<string, string> = {}) =>
    linkTo(`${BOARD_PATHS.map}/${city.slug}`, fixture, {
      ...(query.q.trim() ? { q: query.q.trim() } : {}),
      ...params,
    });
  const near = cities
    .filter((each) => each.id !== city.id && km(city, each) <= NEAR_KM)
    .slice(0, 6);
  const facts: [string, string][] = [
    [num(city.jobs), words.count(t.openJobs, city.jobs)],
    [num(city.companies), words.count(t.hiring, city.companies)],
    ...(city.week ? ([[num(city.week), t.week]] as [string, string][]) : []),
    ...(city.remote ? ([[num(city.remote), t.remote]] as [string, string][]) : []),
    ...(city.pay ? ([[yearly(city.pay), t.pay]] as [string, string][]) : []),
  ];
  const total = data?.total ?? 0;

  return (
    <div className="px-2">
      {city.photo ? (
        <figure className="mb-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- loaded from Wikimedia Commons at the right size */}
          <img
            className="block h-49 w-full rounded-[18px] bg-[#e4e7f2] object-cover max-[861px]:h-52.5"
            src={city.photo.large}
            alt={city.name}
            width={960}
            height={540}
          />
          <figcaption className="mt-1.5 truncate text-[12px] text-soft">
            <a
              className="hover:text-neutral-950 hover:underline"
              href={city.photo.page}
              target="_blank"
              rel="noreferrer"
            >
              {fmt(t.photo, { by: city.photo.by, licence: city.photo.licence })}
            </a>
          </figcaption>
        </figure>
      ) : null}
      <h2 className="font-title text-[32px] leading-[1.12] font-normal tracking-[-0.015em]">
        {city.name}
      </h2>
      <p className="mt-1 text-[15px] leading-[1.5] text-neutral-600">
        {words.country(city.country)}
        {city.roles.length
          ? `. ${fmt(t.mostly, { kinds: city.roles.map(words.kindInText).join(", ") })}`
          : ""}
      </p>
      <dl className="mt-4.5 mb-5 grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-x-3 gap-y-3.5">
        {facts.map(([n, word]) => (
          <div className="flex flex-col-reverse" key={word}>
            <dt className="text-[13px] leading-[1.4] text-neutral-600">{word}</dt>
            <dd className="text-[19px] leading-[1.3] font-semibold tracking-[-0.01em] tabular-nums">
              {n}
            </dd>
          </div>
        ))}
      </dl>
      <a className={btn("ink", "lg", "w-full")} href={href()}>
        {total > city.jobs
          ? fmt(t.seeAround, { count: num(total), city: city.name })
          : fmt(t.seeAll, { city: city.name })}
      </a>

      {companies.length ? (
        <section className="mt-7 [&_h3]:mx-0 [&_h3]:mt-0 [&_h3]:mb-1.5 [&_h3]:text-[15.5px] [&_h3]:font-semibold">
          <h3>{t.whoHires}</h3>
          <ul className="-mx-2 [&_a]:flex [&_a]:items-center [&_a]:gap-3 [&_a]:rounded-xl [&_a]:px-2 [&_a]:py-1.75 [&_a]:text-[15px] [&_a]:text-neutral-950 [&_a_span:last-of-type]:min-w-0 [&_a_span:last-of-type]:flex-1 [&_a_span:last-of-type]:truncate [&_a:hover]:bg-[#eaecf5] [&_b]:font-medium [&_b]:text-neutral-600 [&_b]:tabular-nums">
            {companies.slice(0, COMPANIES).map((c) => (
              <li key={c.slug ?? c.name}>
                <a href={c.slug ? linkTo(`${BOARD_PATHS.company}/${c.slug}`, fixture) : href()}>
                  <Logo
                    company={c.name}
                    src={c.logo}
                    className="size-8.5 flex-none rounded-[10px] [&_img]:size-6.5"
                  />
                  <span>{c.name}</span>
                  <b>{num(c.count)}</b>
                </a>
              </li>
            ))}
          </ul>
          {companies.length > COMPANIES ? (
            <a
              className="mt-2 inline-block text-[14px] underline decoration-[#c9c9c9] underline-offset-3 hover:decoration-current"
              href={href()}
            >
              {t.everyCompany}
            </a>
          ) : null}
        </section>
      ) : data ? null : (
        <div className="grid gap-3.5 px-2 py-3" aria-hidden>
          {Array.from({ length: 6 }, (_, i) => (
            <i className="h-16 rounded-[14px] bg-[#e8ebf4]" key={i} />
          ))}
        </div>
      )}

      {data?.jobs.length ? (
        <section className="mt-7">
          <h3 className="mb-1.5 text-[15.5px] font-semibold">{t.newest}</h3>
          <ul className="-mx-2">
            {data.jobs.slice(0, NEWEST).map((job) => (
              <li key={job.id}>
                <a
                  className="block rounded-xl p-2 text-neutral-950 hover:bg-[#eaecf5]"
                  href={href({ job: job.id })}
                >
                  <span className="block text-[15px] leading-[1.4]">{job.title}</span>
                  <small className="mt-px block text-[13.5px] text-neutral-600">
                    {[job.company, job.pay ? words.pay(job.pay) : "", words.ago(job.postedAt)]
                      .filter(Boolean)
                      .join(", ")}
                  </small>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {near.length ? (
        <section className="mt-7">
          <h3 className="mb-1.5 text-[15.5px] font-semibold">{t.nearby}</h3>
          <div className="mt-2.5 flex flex-wrap gap-1.75">
            {near.map((each) => (
              <button
                className="pointer-events-auto inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 text-[14px] font-medium whitespace-nowrap text-neutral-950 shadow-[inset_0_0_0_1px_#d9d9d9] hover:shadow-[inset_0_0_0_1px_var(--color-neutral-950)]"
                key={each.id}
                type="button"
                onClick={() => onPick(each.id)}
              >
                {each.name}{" "}
                <small className="text-[13px] font-normal text-neutral-600 tabular-nums">
                  {num(each.jobs)}
                </small>
              </button>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
