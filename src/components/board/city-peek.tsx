"use client";

import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import s from "./board.module.css";
import { moneyText } from "./format";
import { Logo } from "./logo";
import m from "./map.module.css";
import { BOARD_PATHS, useBoardHref } from "./site-nav";
import type { BoardQuery, PlaceCity } from "./types";
import { useCityJobs } from "./use-places";
import { useBoardMap, useBoardWords } from "./words";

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
    <div className={m.peek}>
      {city.photo ? (
        <figure className={m.cover}>
          {/* eslint-disable-next-line @next/next/no-img-element -- loaded from Wikimedia Commons at the right size */}
          <img src={city.photo.large} alt={city.name} width={960} height={540} />
          <figcaption>
            <a href={city.photo.page} target="_blank" rel="noreferrer">
              {fmt(t.photo, { by: city.photo.by, licence: city.photo.licence })}
            </a>
          </figcaption>
        </figure>
      ) : null}
      <h2 className={m.cityName}>{city.name}</h2>
      <p className={m.cityLine}>
        {words.country(city.country)}
        {city.roles.length
          ? `. ${fmt(t.mostly, { kinds: city.roles.map(words.kindInText).join(", ") })}`
          : ""}
      </p>
      <dl className={m.facts}>
        {facts.map(([n, word]) => (
          <div key={word}>
            <dt>{word}</dt>
            <dd>{n}</dd>
          </div>
        ))}
      </dl>
      <a className={cn(s.btn, s.fern, s.big, m.all)} href={href()}>
        {total > city.jobs
          ? fmt(t.seeAround, { count: num(total), city: city.name })
          : fmt(t.seeAll, { city: city.name })}
      </a>

      {companies.length ? (
        <section className={m.block}>
          <h3>{t.whoHires}</h3>
          <ul className={m.coList}>
            {companies.slice(0, COMPANIES).map((c) => (
              <li key={c.slug ?? c.name}>
                <a href={c.slug ? linkTo(`${BOARD_PATHS.company}/${c.slug}`, fixture) : href()}>
                  <Logo company={c.name} src={c.logo} className={m.coLogo} />
                  <span>{c.name}</span>
                  <b>{num(c.count)}</b>
                </a>
              </li>
            ))}
          </ul>
          {companies.length > COMPANIES ? (
            <a className={m.more} href={href()}>
              {t.everyCompany}
            </a>
          ) : null}
        </section>
      ) : data ? null : (
        <div className={m.wait} aria-hidden>
          {Array.from({ length: 6 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
      )}

      {data?.jobs.length ? (
        <section className={m.block}>
          <h3>{t.newest}</h3>
          <ul className={m.jobs}>
            {data.jobs.slice(0, NEWEST).map((job) => (
              <li key={job.id}>
                <a href={href({ job: job.id })}>
                  <span>{job.title}</span>
                  <small>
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
        <section className={m.block}>
          <h3>{t.nearby}</h3>
          <div className={m.near}>
            {near.map((each) => (
              <button key={each.id} type="button" onClick={() => onPick(each.id)}>
                {each.name} <small>{num(each.jobs)}</small>
              </button>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
