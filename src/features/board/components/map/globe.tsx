"use client";

// The Map page's map as it opens: the globe with its cities, drawn here from an 11 KB file. The map library weighs
// 260 KB, so it comes when the map is first used (city-map.tsx), and takes over where this drawing stands.
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useBoardMap, useBoardWords } from "../ui/words";
import type { CityMapProps } from "./city-map";
import { BLUE, GLOBE_URL, globeWidth, HOME, INK, SEA, TINTS } from "./map-files";

const CityMap = dynamic(() => import("./city-map").then((x) => x.CityMap), { ssr: false });

const REGIONS = {
  northAmerica: { lon: -97, lat: 39, zoom: 3 },
  latinAmerica: { lon: -64, lat: -14, zoom: 2.6 },
  europe: { lon: 10, lat: 50, zoom: 3.5 },
  africa: { lon: 20, lat: 4, zoom: 2.6 },
  middleEast: { lon: 45, lat: 28, zoom: 3.8 },
  asia: { lon: 100, lat: 26, zoom: 2.6 },
  oceania: { lon: 146, lat: -28, zoom: 3.1 },
} as const;
type Region = keyof typeof REGIONS;

// A country: its code, tint, name's place and size, and its outline as steps in tenths of a degree.
type Country = [string, number, number, number, number, string];
type Box = { id?: number; left: number; top: number; right: number; bottom: number };

const RAD = Math.PI / 180;

const SIGNS = {
  world: "M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  in: "M6 12h12M12 6v12",
  out: "M6 12h12",
};
const Sign = ({ d }: { d: string }) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={d === SIGNS.world ? 1.8 : 3.4}
    strokeLinecap="round"
    aria-hidden
  >
    <path d={d} />
  </svg>
);

// Where a place stands on the drawing, as the map library sees the globe from HOME. One behind the globe's edge is put
// on the edge, so a country half in view is cut there.
function viewFrom(width: number, height: number) {
  const r = globeWidth(width, height) / 2;
  const away = 1.5 * height;
  const horizon = r / (r + away);
  const seenAt = (z: number) => (r * away) / (away + r - r * z);
  const edge = Math.sqrt(1 - horizon ** 2) * seenAt(horizon);
  const [sin, cos] = [Math.sin(HOME.lat * RAD), Math.cos(HOME.lat * RAD)];
  const at = (lon: number, lat: number) => {
    const [turn, up] = [(lon - HOME.lon) * RAD, lat * RAD];
    const x = Math.cos(up) * Math.sin(turn);
    const y = cos * Math.sin(up) - sin * Math.cos(up) * Math.cos(turn);
    const z = sin * Math.sin(up) + cos * Math.cos(up) * Math.cos(turn);
    const seen = z > horizon;
    const by = seen ? seenAt(z) : edge / Math.hypot(x, y);
    return { x: width / 2 + x * by, y: height / 2 - y * by, seen };
  };
  return { at, edge };
}

function outline(
  ctx: CanvasRenderingContext2D,
  rings: string,
  at: ReturnType<typeof viewFrom>["at"],
) {
  ctx.beginPath();
  for (const ring of rings.split("|")) {
    let [lon, lat, first] = [0, 0, true];
    const steps = ring.split(" ").map(Number);
    for (let i = 0; i < steps.length; i += 2) {
      const [dx, dy] = [steps[i]!, steps[i + 1]!];
      // A long straight border follows the globe's curve.
      const parts = first ? 1 : Math.ceil(Math.abs(dx) / 20) || 1;
      for (let part = 1; part <= parts; part++) {
        const { x, y } = at((lon + (dx * part) / parts) / 10, (lat + (dy * part) / parts) / 10);
        if (first) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        first = false;
      }
      lon += dx;
      lat += dy;
    }
    ctx.closePath();
  }
}

export function GlobeMap(props: Omit<CityMapProps, "go" | "onReady" | "onMoved">) {
  const { cities, picked, hover, country, onPick, label } = props;
  const t = useBoardMap();
  const { n, country: nameOf } = useBoardWords();
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<Box[]>([]);
  const drawn = useRef(false);
  const rest = useRef(0);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [world, setWorld] = useState<Country[]>([]);
  const [used, setUsed] = useState(false);
  const [ready, setReady] = useState(false);
  const [go, setGo] = useState<CityMapProps["go"]>(null);
  const [region, setRegion] = useState<Region | null>(null);
  const live = used || picked !== null || country !== null;

  useEffect(() => {
    fetch(GLOBE_URL)
      .then((res) => (res.ok ? res.json() : []))
      .then(setWorld, () => undefined);
    const box = canvas.current!.parentElement!;
    const watch = new ResizeObserver(() =>
      setSize({ width: box.clientWidth, height: box.clientHeight }),
    );
    watch.observe(box);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !size || !world.length) return;
    if (!drawn.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      ctx.canvas.animate([{ opacity: 0 }, {}], { duration: 240, easing: "ease-out" });
    drawn.current = true;
    const { width, height } = size;
    const sharp = Math.min(window.devicePixelRatio || 1, 2);
    ctx.canvas.width = width * sharp;
    ctx.canvas.height = height * sharp;
    ctx.scale(sharp, sharp);
    const { at, edge } = viewFrom(width, height);
    const font = getComputedStyle(ctx.canvas).fontFamily;

    ctx.fillStyle = SEA;
    ctx.arc(width / 2, height / 2, edge, 0, 2 * Math.PI);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    for (const [, tint, , , , rings] of world) {
      ctx.fillStyle = TINTS[tint]!;
      outline(ctx, rings, at);
      ctx.fill("evenodd");
      ctx.stroke();
    }

    // The larger city has the room where two labels would cover each other; every city has its point.
    const taken: Box[] = [];
    const clear = (box: Box) =>
      taken.every(
        (one) =>
          box.right < one.left ||
          box.left > one.right ||
          box.bottom < one.top ||
          box.top > one.bottom,
      );
    const free = (box: Box) => clear(box) && taken.push(box) > 0;
    const shown = cities
      .map((city) => ({ city, ...at(city.lon, city.lat) }))
      .filter(({ seen }) => seen)
      .sort((a, b) => b.city.jobs - a.city.jobs);
    const tags = shown.flatMap(({ city, x, y }) => {
      // Measuring a name fetches the font its letters need, so only a name that may have room is measured.
      if (!clear({ left: x, right: x, top: y - 35, bottom: y - 3 })) return [];
      ctx.font = `12.5px ${font}`;
      const name = ctx.measureText(`${city.name}  `).width;
      ctx.font = `600 12.5px ${font}`;
      const half = (name + ctx.measureText(n(city.jobs)).width) / 2 + 9;
      const box = { id: city.id, left: x - half, right: x + half, top: y - 31, bottom: y - 7 };
      const { left, right, top, bottom } = box;
      const room = { left: left - 4, right: right + 4, top: top - 4, bottom: bottom + 4 };
      return free(room) ? [{ city, box, name }] : [];
    });
    labels.current = tags.map(({ box }) => box);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 2;
    for (const [code, , lon, lat, area] of [...world].sort((a, b) => b[4] - a[4])) {
      const { x, y, seen } = at(lon, lat);
      if (!seen || !code || code === "AQ") continue;
      ctx.font = `${Math.min(13, 10.2 + Math.sqrt(area) / 11)}px ${font}`;
      const name = nameOf(code);
      const half = ctx.measureText(name).width / 2 + 2;
      if (!free({ left: x - half, right: x + half, top: y - 9, bottom: y + 9 })) continue;
      ctx.strokeText(name, x, y);
      ctx.fillStyle = "#5d678a";
      ctx.fillText(name, x, y);
    }

    ctx.lineWidth = 1.5;
    for (const { city, x, y } of shown.reverse()) {
      const jobs = Math.sqrt(city.jobs);
      ctx.beginPath();
      ctx.arc(x, y, jobs < 10 ? 3 + ((jobs - 1) * 2) / 9 : Math.min(8, 5 + (jobs - 10) / 10), 0, 7);
      ctx.fillStyle = BLUE;
      ctx.fill();
      ctx.stroke();
    }

    ctx.textAlign = "left";
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(10, 20, 45, 0.12)";
    // The one pointed at in the list last, above the rest.
    for (const { city, box, name } of tags.sort((a) => (a.city.id === hover ? 1 : -1))) {
      const on = city.id === hover;
      const { left, right, top, bottom } = box;
      ctx.beginPath();
      ctx.roundRect(left, top, right - left, bottom - top, 12);
      ctx.shadowColor = "rgba(10, 20, 45, 0.2)";
      ctx.shadowBlur = 3 * sharp;
      ctx.shadowOffsetY = sharp;
      ctx.fillStyle = on ? INK : "#ffffff";
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.stroke();
      ctx.font = `12.5px ${font}`;
      ctx.fillStyle = on ? "#ffffff" : INK;
      ctx.fillText(city.name, left + 9, (top + bottom) / 2 + 0.5);
      ctx.font = `600 12.5px ${font}`;
      ctx.fillStyle = on ? "#ffffff" : BLUE;
      ctx.fillText(n(city.jobs), left + 9 + name, (top + bottom) / 2 + 0.5);
    }
  }, [world, size, cities, hover, n, nameOf]);

  const move = (to: NonNullable<CityMapProps["go"]>, part: Region | null = null) => {
    setUsed(true);
    setRegion(part);
    setGo(to);
  };
  const button =
    "grid size-9 cursor-pointer place-items-center text-neutral-800 hover:bg-[#f2f2f2] focus-visible:-outline-offset-2";
  const group =
    "overflow-hidden rounded-[18px] bg-white shadow-[0_0_0_1px_rgb(10_20_45/0.1),0_1px_4px_rgb(10_20_45/0.08)]";
  return (
    <>
      {live ? (
        <CityMap
          {...props}
          go={go}
          onReady={() => setReady(true)}
          onMoved={() => setRegion(null)}
        />
      ) : null}
      {ready ? null : (
        <canvas
          ref={canvas}
          role="img"
          aria-label={label}
          className={`absolute inset-0 size-full ${live ? "pointer-events-none" : ""}`}
          // The map's 250 KB come once somebody means to use it, not when the pointer only crosses the globe.
          onPointerEnter={() => (rest.current = window.setTimeout(setUsed, 300, true))}
          onPointerLeave={() => window.clearTimeout(rest.current)}
          onPointerDown={() => setUsed(true)}
          onWheel={() => setUsed(true)}
          onClick={({ nativeEvent: { offsetX: x, offsetY: y } }) => {
            const hit = labels.current.find(
              (box) => x > box.left && x < box.right && y > box.top && y < box.bottom + 7,
            );
            if (hit) onPick(hit.id!);
          }}
        />
      )}
      <div className="absolute right-2.5 bottom-2.5 z-2 grid gap-2.5">
        <div className={group}>
          <button
            type="button"
            className={button}
            title={t.world}
            aria-label={t.world}
            onClick={() => move({ to: "world" })}
          >
            <Sign d={SIGNS.world} />
          </button>
        </div>
        <div className={group}>
          {(["in", "out"] as const).map((to) => (
            <button
              key={to}
              type="button"
              className={`${button} not-first:border-t not-first:border-[#ddd]`}
              aria-label={to === "in" ? t.closer : t.further}
              onClick={() => move({ to })}
            >
              <Sign d={SIGNS[to]} />
            </button>
          ))}
        </div>
      </div>
      <div
        className="absolute bottom-4 left-4 z-2 flex w-fit max-w-[calc(100%_-_330px)] flex-wrap gap-0.5 rounded-[22px] bg-white/95 p-0.75 shadow-[0_0_0_1px_rgb(10_20_45/0.08),0_1px_4px_rgb(10_20_45/0.06)] max-[861px]:hidden"
        role="group"
        aria-label={t.goTo}
      >
        {(Object.keys(REGIONS) as Region[]).map((name) => (
          <button
            className="h-7.5 cursor-pointer rounded-full px-2.75 text-[13.5px] whitespace-nowrap text-neutral-600 hover:bg-[#eaecf5] hover:text-neutral-950 aria-pressed:bg-[#e4e7f2] aria-pressed:text-neutral-950"
            key={name}
            type="button"
            aria-pressed={region === name}
            onClick={() => move({ to: REGIONS[name] }, name)}
          >
            {t.part[name]}
          </button>
        ))}
      </div>
    </>
  );
}
