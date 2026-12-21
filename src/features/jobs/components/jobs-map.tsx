"use client";

import { skipToken, useQuery } from "@tanstack/react-query";
import { LocateFixed, Maximize2, X } from "lucide-react";
import maplibregl from "maplibre-gl";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { errorMessage } from "@/features/account/components/errors";
import { createGlobe, type Globe } from "@/components/globe/create-globe";
import { citiesFromPins, GLOBE_ZOOM, spansWorld } from "@/components/globe/globe-config";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { api } from "@/lib/api/client";
import type { JobMatchesRequestBody } from "@/lib/api/types";
import type { MapPin } from "@/features/jobs/lib/feed/types";
import { useAppQueryClient } from "@/lib/queries/client";
import { cn } from "@/lib/utils";
import { locate } from "./geolocate";
import { serverFocus, type JobFocus } from "./job-focus";
import { type MapJob, type RankedCity, rankCities } from "./map-rank";
import { useRegionName } from "./near-filter";
import { cityLabel, MAP_PANEL_HEIGHT } from "./view";

export type { MapJob } from "./map-rank";

const LISTED = 12;
// Flat off-white paper with a still grain over it, then MapLibre's own parts, whose sheet loads outside the layers.
const GLOBE = cn(
  "relative size-full bg-[#f4f3ef] after:pointer-events-none after:absolute after:inset-0 after:z-1 after:bg-paper-grain after:opacity-35 after:mix-blend-multiply",
  "[&_.maplibregl-canvas]:focus-visible:outline-2! [&_.maplibregl-canvas]:focus-visible:-outline-offset-2! [&_.maplibregl-canvas]:focus-visible:outline-[#c2412d]!",
  "[&_.maplibregl-popup-content]:rounded-xl! [&_.maplibregl-popup-content]:bg-[#fbfaf6]! [&_.maplibregl-popup-content]:px-3.5! [&_.maplibregl-popup-content]:py-2.5! [&_.maplibregl-popup-content]:font-sans [&_.maplibregl-popup-content]:text-[12px]/[1.5] [&_.maplibregl-popup-content]:text-[#22292e] [&_.maplibregl-popup-content]:shadow-[0_0_0_1px_rgb(34_41_46/0.14),0_10px_30px_-12px_rgb(34_41_46/0.25)]! [&_.maplibregl-popup-tip]:hidden!",
  "[&_.maplibregl-ctrl-group:not(:empty)]:overflow-hidden! [&_.maplibregl-ctrl-group:not(:empty)]:rounded-[10px]! [&_.maplibregl-ctrl-group:not(:empty)]:shadow-(--ring)! [&_.maplibregl-ctrl-group_button]:size-8! [&_.maplibregl-ctrl-attrib]:font-sans! [&_.maplibregl-ctrl-attrib]:text-[11px]/[1.4]!",
);
const TIP =
  "[&_:is(b,span)]:block [&_:is(b,span)]:max-w-55 [&_:is(b,span)]:truncate [&_b]:font-semibold [&_span]:text-muted";
const RANK =
  "grid size-5.5 cursor-pointer place-items-center rounded-full bg-[#22292e] font-sans text-[11px]/none font-semibold text-[#fbfaf6] shadow-[0_0_0_2px_#fbfaf6,0_4px_10px_-2px_rgb(34_41_46/0.3)] transition-[scale] duration-400 hover:scale-115 data-active:scale-115 data-active:bg-[#c2412d] motion-reduce:transition-none";
const RANK_OFFSET: [number, number] = [14, -14];
const TIP_OFFSET = { rank: 26, dot: 14 };
const MAP_STALE_MS = 5 * 60_000;

type JobsMapProps = {
  userId: string;
  body: Omit<JobMatchesRequestBody, "view" | "page"> | null;
  // No company panel on the Free plan: its companies open nothing.
  onCompany?: (name: string) => void;
  // The Free plan's pins, sent with its 5 matches (map.ts pinsForJobs): the map asks for no others.
  pins?: readonly MapPin[];
  // The list's jobs in order, the first at rank `firstRank`; their cities get numbered badges.
  jobs?: readonly MapJob[];
  firstRank?: number;
  focus?: JobFocus;
  onPick?: (jobId: string) => void;
};

const NO_FOCUS: Pick<JobFocus, "get" | "subscribe"> = {
  get: serverFocus,
  subscribe: () => () => {},
};

function tipBox(title: string, line: string): HTMLElement {
  const box = document.createElement("div");
  const name = document.createElement("b");
  name.textContent = title;
  const rest = document.createElement("span");
  rest.textContent = line;
  box.append(name, rest);
  return box;
}

export default function JobsMap({
  userId,
  body,
  onCompany,
  pins,
  jobs = [],
  firstRank = 1,
  focus,
  onPick,
}: JobsMapProps) {
  const t = useMessages("jobs");
  const format = useFormat();
  const regionName = useRegionName();
  const client = useAppQueryClient();
  const frameRef = useRef<HTMLDivElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<Globe | null>(null);
  const tipRef = useRef<maplibregl.Popup | null>(null);
  const markersRef = useRef(new Map<RankedCity, maplibregl.Marker>());
  const [ready, setReady] = useState(false);
  const [locating, setLocating] = useState(false);
  const [denied, setDenied] = useState(false);
  const [cityKey, setCityKey] = useState<string | null>(null);
  const pickJob = useRef(onPick);
  useEffect(() => {
    pickJob.current = onPick;
  });
  const store = focus ?? NO_FOCUS;
  const pointed = useSyncExternalStore(store.subscribe, store.get, serverFocus);
  const activeId = pointed.hover ?? pointed.picked ?? jobs[0]?.id ?? null;

  const query = useQuery(
    {
      queryKey: ["job-map", userId, body],
      queryFn: body && !pins ? ({ signal }) => api.jobMap(body, signal) : skipToken,
      staleTime: MAP_STALE_MS,
    },
    client,
  );
  const given = useMemo(
    () =>
      pins
        ? {
            pins: [...pins],
            openings: jobs.length,
            placed: pins.reduce((sum, pin) => sum + pin.roles, 0),
          }
        : null,
    [pins, jobs.length],
  );
  const data = given ?? query.data ?? null;
  const cities = useMemo(
    () => citiesFromPins(data?.pins ?? [], (city) => cityLabel(city, regionName)),
    [data, regionName],
  );
  const ranks = useMemo(
    () => rankCities(data?.pins ?? [], jobs, firstRank),
    [data, jobs, firstRank],
  );
  const city = cities.find((item) => item.key === cityKey) ?? null;
  const words = t.map.controls;
  const pickedJob = jobs.find((job) => job.id === pointed.picked) ?? null;
  // A picked job with no pin keeps the globe where it is and says why.
  const pinNote =
    pickedJob && data && !ranks.pinOfJob.has(pickedJob.id)
      ? pickedJob.remote
        ? t.map.remoteJob
        : t.map.noPin
      : null;
  const flight = useRef({ pointed, ranks });
  const tipWords = useRef({ t, format });
  useEffect(() => {
    flight.current = { pointed, ranks };
    tipWords.current = { t, format };
  });

  useEffect(() => {
    const element = holder.current;
    if (!element) return;
    let live = true;
    const globe = createGlobe({
      element,
      frame: frameRef.current ?? undefined,
      words: { label: t.map.label, ...words },
      onCity: (key) => setCityKey(key),
      tip: (roles, label) => {
        const { t: words, format: numbers } = tipWords.current;
        const count = numbers.plural(words.map.here, roles);
        return label ? [label, count] : [count, words.map.zoomHint];
      },
      tipClass: TIP,
    });
    globeRef.current = globe;
    tipRef.current = new maplibregl.Popup({
      closeButton: false,
      closeOnClick: false,
      offset: TIP_OFFSET.dot,
      maxWidth: "260px",
      className: TIP,
    });
    void globe.ready.then(() => {
      if (live) setReady(true);
    });
    return () => {
      live = false;
      tipRef.current?.remove();
      tipRef.current = null;
      globe.destroy();
      globeRef.current = null;
      setReady(false);
    };
    // The globe is made once; its words and handlers are read through refs and state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const globe = globeRef.current;
    if (!ready || !globe) return;
    globe.setCities(cities);
    // Matches all over the world keep the spinning globe; a region's are framed.
    const points = cities.map((item) => [item.lng, item.lat] as [number, number]);
    if (points.length > 0 && !spansWorld(points)) globe.showAll(600);
  }, [ready, cities]);

  useEffect(() => {
    if (ready) globeRef.current?.select(city?.key ?? null);
  }, [ready, city]);

  // The panel takes focus when it opens, so a keyboard lands in its list; Esc closes it.
  useEffect(() => {
    if (cityKey) panelRef.current?.focus({ preventScroll: true });
  }, [cityKey]);

  // A picked row flies the globe to its city, close enough to see it; a row with no pin leaves it be.
  useEffect(() => {
    const globe = globeRef.current;
    const { pointed: now, ranks: placed } = flight.current;
    const pin = now.picked ? placed.pinOfJob.get(now.picked) : undefined;
    if (!ready || !globe || now.turn === 0 || !pin) return;
    globe.flyTo(pin.lng, pin.lat, GLOBE_ZOOM.job);
  }, [ready, pointed.turn]);

  useEffect(() => {
    const map = globeRef.current?.map;
    if (!ready || !map) return;
    const made = new Map<RankedCity, maplibregl.Marker>();
    // Added last to first, so the best match sits on top where badges touch.
    for (const entry of [...ranks.ranked].reverse()) {
      // MapLibre moves the outer element; the badge inside grows, so a scale never touches that move.
      const element = document.createElement("div");
      element.setAttribute("aria-hidden", "true");
      const dot = document.createElement("span");
      dot.className = RANK;
      dot.textContent = format.number(entry.rank);
      element.append(dot);
      element.addEventListener("click", (event) => {
        event.stopPropagation();
        setCityKey(entry.key);
        const first = entry.jobIds[0];
        if (first) pickJob.current?.(first);
      });
      const marker = new maplibregl.Marker({
        element,
        offset: RANK_OFFSET,
        opacityWhenCovered: "0",
      })
        .setLngLat([entry.pin.lng, entry.pin.lat])
        .addTo(map);
      made.set(entry, marker);
    }
    markersRef.current = made;
    return () => {
      for (const marker of made.values()) marker.remove();
      markersRef.current = new Map();
    };
  }, [ready, ranks, format]);

  // The tip names the row being pointed at, over its city.
  useEffect(() => {
    const map = globeRef.current?.map;
    const tip = tipRef.current;
    if (!ready || !map || !tip) return;
    const key = activeId ? (ranks.cityOfJob.get(activeId) ?? null) : null;
    const entry = key ? (ranks.ranked.find((item) => item.key === key) ?? null) : null;
    const pin = activeId ? (ranks.pinOfJob.get(activeId) ?? null) : null;
    const job = jobs.find((item) => item.id === activeId);
    for (const [cityEntry, marker] of markersRef.current) {
      const element = marker.getElement();
      element.firstElementChild?.toggleAttribute("data-active", cityEntry === entry);
      element.style.zIndex = cityEntry === entry ? "1" : "";
    }
    if (!pin || !job) {
      tip.remove();
      return;
    }
    tip
      .setOffset(entry ? TIP_OFFSET.rank : TIP_OFFSET.dot)
      .setLngLat([pin.lng, pin.lat])
      .setDOMContent(tipBox(job.company, job.title))
      .addTo(map);
  }, [ready, ranks, jobs, activeId]);

  function openCity(key: string) {
    const target = cities.find((item) => item.key === key);
    if (!target) return;
    setCityKey(key);
    globeRef.current?.flyTo(target.lng, target.lat, GLOBE_ZOOM.city);
  }

  function goToMe() {
    setLocating(true);
    setDenied(false);
    locate()
      .then((point) => globeRef.current?.flyTo(point.lng, point.lat, GLOBE_ZOOM.job))
      .catch(() => setDenied(true))
      .finally(() => setLocating(false));
  }

  const top = cities.slice(0, LISTED);
  const inCity = city
    ? jobs.flatMap((job, index) =>
        ranks.cityOfJob.get(job.id) === city.key ? [{ job, rank: firstRank + index }] : [],
      )
    : [];
  const control = "h-8 px-2.5 text-[length:var(--text-13,0.8125rem)] shadow-(--sh-2)";

  return (
    <section aria-label={t.map.label} className="flex min-w-0 flex-col gap-3 xl:sticky xl:top-8">
      {query.isError ? (
        <Alert
          variant="error"
          title={t.map.failed}
          action={
            <Button variant="secondary" size="sm" onClick={() => void query.refetch()}>
              {t.map.tryAgain}
            </Button>
          }
        >
          {errorMessage(query.error)}
        </Alert>
      ) : null}
      <div className="flex flex-col overflow-hidden rounded-[20px] border border-border bg-surface shadow-(--sh-1)">
        <div ref={frameRef} className={cn("relative bg-surface", MAP_PANEL_HEIGHT)}>
          <div ref={holder} className={GLOBE} aria-describedby="jobs-globe-keys" />
          <div className="absolute top-3 left-3 z-10 flex flex-wrap gap-2 pr-14">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => globeRef.current?.showAll()}
              disabled={cities.length === 0}
              className={control}
            >
              <Maximize2 aria-hidden />
              {t.map.showAll}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              loading={locating}
              onClick={goToMe}
              className={control}
            >
              <LocateFixed aria-hidden />
              {t.map.myLocation}
            </Button>
          </div>
          {city ? (
            <div
              ref={panelRef}
              tabIndex={-1}
              role="region"
              aria-label={city.label}
              className="absolute inset-x-3 bottom-3 z-3 flex max-h-[58%] animate-fade-in flex-col overflow-hidden rounded-2xl bg-[#fbfaf6] text-[#22292e] shadow-[0_0_0_1px_rgb(34_41_46/0.14),0_18px_40px_-18px_rgb(34_41_46/0.3)] focus-visible:outline-hidden motion-reduce:animate-none sm:top-14 sm:right-auto sm:bottom-auto sm:max-h-[calc(100%-96px)] sm:w-70"
              onKeyDown={(event) => {
                if (event.key === "Escape") setCityKey(null);
              }}
            >
              <div className="flex items-start justify-between gap-3 border-b border-border px-4 pt-3 pb-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{city.label}</p>
                  <p className="text-xs/5 text-muted">{format.plural(t.map.here, city.roles)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setCityKey(null)}
                  aria-label={fmt(t.map.city.close, { city: city.label })}
                  className="-mr-1.5 grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-ink/5 hover:text-ink focus-visible:bg-ink/5 focus-visible:outline-hidden"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2">
                {inCity.length > 0 ? (
                  <>
                    <h4 className="px-2 pt-1 pb-1 text-[11px] font-semibold tracking-wide text-subtle uppercase">
                      {t.map.city.inList}
                    </h4>
                    <ul className="mb-2">
                      {inCity.map(({ job, rank }) => (
                        <li key={job.id}>
                          <button
                            type="button"
                            onClick={() => onPick?.(job.id)}
                            className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left hover:bg-ink/5 focus-visible:bg-ink/5 focus-visible:outline-hidden"
                          >
                            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#22292e] text-[11px] font-semibold text-white tabular-nums">
                              {format.number(rank)}
                            </span>
                            <span className="flex min-w-0 flex-col">
                              <span className="truncate text-sm font-medium text-ink">
                                {job.title}
                              </span>
                              <span className="truncate text-xs/5 text-muted">{job.company}</span>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : null}
                <h4 className="px-2 pt-1 pb-1 text-[11px] font-semibold tracking-wide text-subtle uppercase">
                  {t.map.city.companies}
                </h4>
                <ul>
                  {(city.companies ?? []).map((company) => {
                    const inner = (
                      <>
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            aria-hidden
                            className={cn(
                              "size-2 shrink-0 rounded-full",
                              company.hiring ? "bg-[#c2412d]" : "bg-ink/25",
                            )}
                          />
                          <span className="truncate text-sm text-ink">{company.name}</span>
                        </span>
                        <span className="shrink-0 text-xs text-muted tabular-nums">
                          {format.number(company.roles)}
                        </span>
                      </>
                    );
                    const row =
                      "flex w-full items-center justify-between gap-3 rounded-xl px-2 py-1.5";
                    return (
                      <li key={company.name}>
                        {onCompany ? (
                          <button
                            type="button"
                            onClick={() => onCompany(company.name)}
                            aria-label={`${fmt(t.map.see, { company: company.name })} · ${format.plural(t.map.here, company.roles)}`}
                            className={cn(
                              row,
                              "text-left hover:bg-ink/5 focus-visible:bg-ink/5 focus-visible:outline-hidden",
                            )}
                          >
                            {inner}
                          </button>
                        ) : (
                          <div className={row}>{inner}</div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          ) : null}
          {pinNote ? (
            <p
              role="status"
              className="absolute bottom-3 left-3 z-10 max-w-[calc(100%-1.5rem)] rounded-lg bg-surface px-3 py-1.5 text-xs/5 text-muted shadow-[var(--ring),var(--sh-2)]"
            >
              {pinNote}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-t border-border px-4 py-2.5">
          <p className="text-xs/5 text-muted" aria-live="polite">
            {query.isPending && body && !pins ? (
              <span className="inline-flex items-center gap-2">
                <Spinner className="size-3.5" />
                {t.map.loading}
              </span>
            ) : data && data.placed > 0 ? (
              fmt(t.map.placed, {
                placed: format.number(data.placed),
                openings: format.number(data.openings),
              })
            ) : data ? (
              t.map.none
            ) : null}
          </p>
          <p className="text-[11px]/5 text-subtle">{t.map.credit}</p>
          {cities.length > 0 ? (
            <p className="w-full text-xs/5 text-subtle">{t.map.bubbles}</p>
          ) : null}
          <p id="jobs-globe-keys" className="sr-only">
            {t.map.keys}
          </p>
        </div>
      </div>
      {denied ? (
        <p role="alert" className="text-xs/5 text-fail-ink">
          {t.filters.locationOff}
        </p>
      ) : null}
      {/* The globe's cities as a list too: a keyboard or a screen reader opens a city from here. */}
      {top.length > 0 ? (
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-ink">{t.map.most}</h3>
          <ul className="flex flex-wrap gap-1.5">
            {top.map((item) => (
              <li key={item.key}>
                <button
                  type="button"
                  onClick={() => openCity(item.key)}
                  aria-pressed={item.key === cityKey}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs/5 text-ink transition-colors hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c2412d] aria-pressed:border-ink/40 aria-pressed:bg-ink/5"
                >
                  <span className="max-w-48 truncate">{item.label}</span>
                  <span className="text-muted tabular-nums">{format.number(item.roles)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </section>
  );
}
