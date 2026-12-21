"use client";

// The Map page's map: a real one on a globe, to turn and to zoom in to street level. Each city is a label with its
// number of open jobs; where labels would cover each other the larger city has it, and the other is a point until
// there is room.
import maplibregl, {
  type ExpressionSpecification,
  type GeoJSONSource,
  type LayerSpecification,
  type MapLayerMouseEvent,
  type StyleSpecification,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import { GLOBE_STYLE_URL } from "@/components/globe/globe-config";
import { fmt } from "@/i18n/fmt";
import { moneyText } from "./format";
import { WORLD_URL } from "./map-files";
import type { PlaceCity } from "./types";
import { useBoardMap, useBoardWords } from "./words";

const SEA = "#c5d7f7";
const LAND = "#ffffff";
const INK = "#0a0a0a";
const BLUE = "#2f4ec4";
const REGIONS = [
  { id: "northAmerica", lon: -97, lat: 39, zoom: 3 },
  { id: "latinAmerica", lon: -64, lat: -14, zoom: 2.6 },
  { id: "europe", lon: 10, lat: 50, zoom: 3.5 },
  { id: "africa", lon: 20, lat: 4, zoom: 2.6 },
  { id: "middleEast", lon: 45, lat: 28, zoom: 3.8 },
  { id: "asia", lon: 100, lat: 26, zoom: 2.6 },
  { id: "oceania", lon: 146, lat: -28, zoom: 3.1 },
] as const;
const HOME = { lon: -42, lat: 40 };

// The pen drawings' paints, very light, one a country so that no two neighbours match (world.json "tint"), and
// one clear blue-violet for the chosen country.
const TINTS = ["#e5eaff", "#fdebe6", "#ebe5fd", "#f4f4fc", "#e4f1fe"] as const;
const CHOSEN = "#bac6fb";
const tints = (chosen: string | null): ExpressionSpecification => {
  const tint = ["at", ["get", "tint"], ["literal", [...TINTS]]] as ExpressionSpecification;
  return [
    "to-color",
    ["case", ["==", ["get", "code"], chosen ?? "-"], CHOSEN, tint],
  ] as ExpressionSpecification;
};
// The countries' shapes are coarse: they fade as a person comes close, where the base map draws the coast.
const FAR: ExpressionSpecification = ["interpolate", ["linear"], ["zoom"], 4.5, 1, 6.5, 0];

// What the globe is drawn with at once: our own small file of the world's countries, so it never waits for the base map.
const GLOBE: StyleSpecification = {
  version: 8,
  projection: { type: "globe" },
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: {},
  layers: [
    {
      id: "ground",
      type: "background",
      paint: { "background-color": ["step", ["zoom"], SEA, 5, LAND] },
    },
  ],
};

async function read<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return (await res.json()) as T;
}

// From this zoom on the base map joins in. Its tiles of the whole world weigh 6 MB, so the first view does without.
const NEAR = 3;

interface World {
  type: "FeatureCollection";
  features: {
    type: "Feature";
    properties: { code: string; tint: number; lon: number; lat: number; size: number };
    geometry: { type: "MultiPolygon"; coordinates: [number, number][][][] };
  }[];
}

// The countries' names on the first view, in the reader's language.
const namesOf = (world: World, nameOf: (code: string) => string): MapPoints => ({
  type: "FeatureCollection",
  features: world.features.flatMap(({ properties: { code, lon, lat, size } }) =>
    code && code !== "AQ"
      ? {
          type: "Feature" as const,
          geometry: { type: "Point" as const, coordinates: [lon, lat] },
          properties: { name: nameOf(code), size },
        }
      : [],
  ),
});

// The base map over it, quieter: a pale sea, thin borders, English names, no pictures, and no cities of its own until a
// person is close, as the cities here are ours.
function quiet(style: StyleSpecification): LayerSpecification[] {
  return style.layers.flatMap((layer): LayerSpecification[] => {
    if (layer.type === "background" || /shield|ice|glacier/.test(layer.id)) return [];
    const quiet = quieter(layer);
    return [{ ...quiet, minzoom: Math.max(quiet.minzoom ?? 0, NEAR) } as LayerSpecification];
  });
}

function quieter(layer: LayerSpecification): LayerSpecification {
  if (layer.type === "fill" && /^water/.test(layer.id))
    return { ...layer, paint: { ...layer.paint, "fill-color": SEA } };
  if (layer.type === "line" && /^boundary/.test(layer.id))
    return { ...layer, paint: { ...layer.paint, "line-color": "#aeb9d6" } };
  if (layer.type === "fill" && /park|landcover|landuse|wood/.test(layer.id))
    // Woods and towns only once the countries' own colours are gone: they would lie on them as pale patches.
    return {
      ...layer,
      minzoom: Math.max(layer.minzoom ?? 0, 6.5),
      paint: { ...layer.paint, "fill-color": "#eef0fb" },
    };
  if (layer.type !== "symbol") return layer;
  const near = /^label_(city|town|village|other)/.test(layer.id);
  const named = layer.layout?.["text-field"] !== undefined && !/highway/.test(layer.id);
  const layout = { ...layer.layout };
  delete layout["icon-image"];
  if (named) layout["text-field"] = ["coalesce", ["get", "name:en"], ["get", "name"]];
  return {
    ...layer,
    ...(near ? { minzoom: Math.max(layer.minzoom ?? 0, 8) } : {}),
    layout,
    paint: { ...layer.paint, "text-color": "#5d678a", "text-halo-color": "rgba(255,255,255,0.9)" },
  };
}

type MapPoints = Exclude<Parameters<GeoJSONSource["setData"]>[0], string>;
const points = (cities: readonly PlaceCity[], numberOf: (value: number) => string): MapPoints => ({
  type: "FeatureCollection",
  features: cities.map((city) => ({
    type: "Feature",
    geometry: { type: "Point", coordinates: [city.lon, city.lat] },
    properties: { id: city.id, name: city.name, jobs: city.jobs, text: numberOf(city.jobs) },
  })),
});

// A label's shape, stretched to its words by the map: a round white tag with a thin edge and a short tail of shadow.
const TAG = { w: 44, h: 32, pad: 4, scale: 2 } as const;
function tag(fill: string, edge: string): ImageData {
  const { w, h, pad, scale } = TAG;
  const canvas = document.createElement("canvas");
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  ctx.shadowColor = "rgba(10, 20, 45, 0.2)";
  ctx.shadowBlur = 3 * scale;
  ctx.shadowOffsetY = 1 * scale;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(pad, pad, w - 2 * pad, h - 2 * pad, (h - 2 * pad) / 2);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1;
  ctx.stroke();
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}
const tagShape = () => {
  const { w, h, pad, scale: k } = TAG;
  const round = (h - 2 * pad) / 2;
  return {
    pixelRatio: k,
    stretchX: [[(pad + round) * k, (w - pad - round) * k]] as [number, number][],
    stretchY: [[(h / 2 - 1) * k, (h / 2 + 1) * k]] as [number, number][],
    content: [(pad + 9) * k, (pad + 4) * k, (w - pad - 9) * k, (h - pad - 4) * k] as [
      number,
      number,
      number,
      number,
    ],
  };
};

const isOn = (id: number | null): ExpressionSpecification => ["==", ["get", "id"], id ?? -1];
const words = (id: number | null): ExpressionSpecification => [
  "format",
  ["get", "name"],
  { "text-color": ["case", isOn(id), "#ffffff", INK] },
  "  ",
  {},
  ["get", "text"],
  {
    "text-color": ["case", isOn(id), "#ffffff", BLUE],
    "text-font": ["literal", ["Noto Sans Bold"]],
  },
];

// A globe, drawn as the map library draws its own buttons.
const WORLD = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='%23262626' stroke-width='1.8' stroke-linecap='round'%3E%3Ccircle cx='12' cy='12' r='9'/%3E%3Cpath d='M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18'/%3E%3C/svg%3E") no-repeat center`;
const TIP =
  "grid w-52.5 px-3.5 pb-3 [&_b]:mt-2.5 [&_b]:text-[15px] [&_b]:font-semibold [&_b]:text-neutral-950 [&_img]:-mx-3.5 [&_img]:block [&_img]:h-28 [&_img]:w-[calc(100%_+_28px)] [&_img]:max-w-none [&_img]:bg-[#e4e7f2] [&_img]:object-cover [&_span]:text-[13px] [&_span]:leading-[1.5] [&_span]:text-neutral-600";
// lines: what the card over a city says under its name.
function tipOf(city: PlaceCity, lines: string[]): HTMLElement {
  const box = document.createElement("div");
  box.className = TIP;
  if (city.photo) {
    const img = document.createElement("img");
    img.src = city.photo.small;
    img.alt = "";
    box.append(img);
  }
  const line = (tagName: "b" | "span", text: string) => {
    const el = document.createElement(tagName);
    el.textContent = text;
    box.append(el);
  };
  line("b", city.name);
  for (const text of lines) line("span", text);
  return box;
}

export function CityMap({
  cities,
  picked,
  hover,
  country,
  onPick,
  label,
}: {
  cities: readonly PlaceCity[];
  picked: PlaceCity | null;
  // The city pointed at in the list.
  hover: number | null;
  // A chosen country's code: the map shows all of its cities.
  country: string | null;
  onPick: (id: number) => void;
  label: string;
}) {
  const t = useBoardMap();
  const { count, n, country: nameOf } = useBoardWords();
  const box = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<maplibregl.Map | null>(null);
  const [failed, setFailed] = useState(false);
  const [region, setRegion] = useState<string | null>(null);
  const linesOf = (city: PlaceCity) => [
    fmt(t.at, { jobs: count(t.jobs, city.jobs), companies: count(t.companies, city.companies) }),
    ...(city.pay
      ? [
          fmt(t.usualPay, {
            pay: moneyText({ ...city.pay, min: city.pay.median, max: city.pay.median }),
          }),
        ]
      : []),
  ];
  const latest = useRef({ cities, onPick, linesOf, n, country, nameOf, world: t.world });
  useEffect(() => {
    latest.current = { cities, onPick, linesOf, n, country, nameOf, world: t.world };
  });

  useEffect(() => {
    const container = box.current;
    if (!container) return;
    let made: maplibregl.Map | null = null;
    let off = false;
    // Both at once, beside the map's own start.
    const world = read<World>(WORLD_URL);
    const base = read<StyleSpecification>(GLOBE_STYLE_URL);
    try {
      made = new maplibregl.Map({
        container,
        style: GLOBE,
        center: [HOME.lon, HOME.lat],
        zoom: worldZoom(container),
        minZoom: 0.8,
        maxZoom: 13,
        attributionControl: { compact: true },
        pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      });
      const it = made;
      it.dragRotate.disable();
      it.touchZoomRotate.disableRotation();
      it.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
      it.addControl(
        worldButton(latest.current.world, () => {
          setRegion(null);
          home(it, container);
        }),
        "bottom-right",
      );
      it.getCanvas().setAttribute("aria-label", label);
      it.on("style.load", () => {
        it.addImage("tag", tag("#ffffff", "rgba(10, 20, 45, 0.12)"), tagShape());
        it.addImage("tag-on", tag(INK, INK), tagShape());
        it.addSource("cities", {
          type: "geojson",
          data: points(latest.current.cities, latest.current.n),
        });
        it.addLayer({
          id: "dots",
          type: "circle",
          source: "cities",
          paint: {
            "circle-color": BLUE,
            "circle-radius": [
              "interpolate",
              ["linear"],
              ["sqrt", ["get", "jobs"]],
              1,
              3,
              10,
              5,
              40,
              8,
            ],
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 1.5,
          },
        });
        it.addLayer({
          id: "tags",
          type: "symbol",
          source: "cities",
          layout: {
            "icon-image": "tag",
            "icon-text-fit": "both",
            "text-field": words(null),
            "text-font": ["Noto Sans Regular"],
            "text-size": 12.5,
            "text-max-width": 40,
            "text-anchor": "bottom",
            "text-offset": [0, -0.9],
            "symbol-sort-key": ["-", ["get", "jobs"]],
            "icon-padding": 3,
          },
        });
        if (!off) setMap(it);
        world.then(
          (data) => {
            if (off) return;
            it.addSource("world", { type: "geojson", data });
            // Under everything else: the first layer is the ground.
            const above = it.getStyle().layers[1]!.id;
            it.addLayer(
              {
                id: "countries",
                type: "fill",
                source: "world",
                maxzoom: 7,
                paint: { "fill-color": tints(latest.current.country), "fill-opacity": FAR },
              },
              above,
            );
            it.addLayer(
              {
                id: "borders",
                type: "line",
                source: "world",
                maxzoom: NEAR + 1,
                paint: { "line-color": "#ffffff", "line-width": 1 },
              },
              above,
            );
            it.addSource("names", {
              type: "geojson",
              data: namesOf(data, latest.current.nameOf),
            });
            it.addLayer(
              {
                id: "names",
                type: "symbol",
                source: "names",
                maxzoom: NEAR,
                layout: {
                  "text-field": ["get", "name"],
                  "text-font": ["Noto Sans Regular"],
                  "text-size": [
                    "interpolate",
                    ["linear"],
                    ["sqrt", ["get", "size"]],
                    3,
                    10.5,
                    30,
                    13,
                  ],
                  "text-max-width": 7,
                  "symbol-sort-key": ["-", ["get", "size"]],
                },
                paint: {
                  "text-color": "#5d678a",
                  "text-halo-color": "#ffffff",
                  "text-halo-width": 1,
                },
              },
              "dots",
            );
          },
          () => undefined,
        );
        base.then(
          (style) => {
            if (off) return;
            for (const [id, source] of Object.entries(style.sources)) it.addSource(id, source);
            for (const layer of quiet(style)) it.addLayer(layer, "dots");
          },
          // The globe and its cities stand without it.
          () => undefined,
        );
      });
      const tip = new maplibregl.Popup({
        closeButton: false,
        closeOnClick: false,
        offset: 14,
        maxWidth: "230px",
        className: "city-tip",
      });
      it.on("mousemove", ["tags", "dots"], (event: MapLayerMouseEvent) => {
        const feature = event.features?.[0];
        const city = latest.current.cities.find((each) => each.id === feature?.properties.id);
        if (!feature || !city) return;
        it.getCanvas().style.cursor = "pointer";
        const at: [number, number] = [city.lon, city.lat];
        if (tip.isOpen() && tip.getLngLat().lng === at[0] && tip.getLngLat().lat === at[1]) return;
        tip
          .setLngLat(at)
          .setDOMContent(tipOf(city, latest.current.linesOf(city)))
          .addTo(it);
      });
      it.on("mouseleave", ["tags", "dots"], () => {
        it.getCanvas().style.cursor = "";
        tip.remove();
      });
      it.on("click", ["tags", "dots"], (event: MapLayerMouseEvent) => {
        tip.remove();
        const id = event.features?.[0]?.properties.id as number | undefined;
        if (id !== undefined) latest.current.onPick(id);
      });
      it.on("dragstart", () => setRegion(null));
    } catch {
      // No WebGL: the list beside it has every city.
      world.catch(() => undefined);
      base.catch(() => undefined);
      queueMicrotask(() => {
        if (!off) setFailed(true);
      });
    }
    return () => {
      off = true;
      made?.remove();
      setMap(null);
    };
  }, [label]);

  useEffect(() => {
    (map?.getSource("cities") as GeoJSONSource | undefined)?.setData(points(cities, n));
  }, [map, cities, n]);

  // The picked city, or the one pointed at in the list, is the black label, above every other.
  const on = picked?.id ?? hover;
  useEffect(() => {
    if (!map) return;
    map.setLayoutProperty("tags", "icon-image", ["case", isOn(on), "tag-on", "tag"]);
    map.setLayoutProperty("tags", "text-field", words(on));
    map.setLayoutProperty("tags", "symbol-sort-key", [
      "case",
      isOn(on),
      -1e9,
      ["-", ["get", "jobs"]],
    ]);
  }, [map, on]);

  useEffect(() => {
    if (map?.getLayer("countries")) map.setPaintProperty("countries", "fill-color", tints(country));
  }, [map, country]);

  const at = picked?.id ?? null;
  const was = useRef<{ at: number | null; country: string | null }>({ at: null, country: null });
  useEffect(() => {
    if (!map) return;
    const before = was.current;
    was.current = { at, country };
    if (at !== null) {
      const city = latest.current.cities.find((each) => each.id === at);
      if (city && before.at !== at)
        map.flyTo({
          center: [city.lon, city.lat],
          zoom: Math.max(map.getZoom(), 8.5),
          duration: 1400,
        });
      return;
    }
    if (country) return;
    if (before.at !== null || before.country) home(map, box.current!);
  }, [map, at, country]);

  // A country's cities arrive after it is chosen: frame them then.
  const only =
    country && cities.length && cities.every((c) => c.country === country) ? country : null;
  useEffect(() => {
    if (!map || !only || at !== null) return;
    const bounds = new maplibregl.LngLatBounds();
    for (const city of latest.current.cities) bounds.extend([city.lon, city.lat]);
    map.fitBounds(bounds, { padding: 90, maxZoom: 7, duration: 1200 });
  }, [map, only, at]);

  return (
    <>
      <div ref={box} className="absolute! inset-0" />
      {failed ? (
        <p className="absolute inset-0 grid place-items-center p-6 text-center text-neutral-600">
          {t.noMap}
        </p>
      ) : (
        <div
          className="absolute bottom-4 left-4 z-2 flex w-fit max-w-[calc(100%_-_330px)] flex-wrap gap-0.5 rounded-[22px] bg-white/95 p-0.75 shadow-[0_0_0_1px_rgb(10_20_45/0.08),0_1px_4px_rgb(10_20_45/0.06)] max-[861px]:hidden"
          role="group"
          aria-label={t.goTo}
        >
          {REGIONS.map(({ id: name, lon, lat, zoom }) => (
            <button
              className="h-7.5 cursor-pointer rounded-full px-2.75 text-[13.5px] whitespace-nowrap text-neutral-600 hover:bg-[#eaecf5] hover:text-neutral-950 aria-pressed:bg-[#e4e7f2] aria-pressed:text-neutral-950"
              key={name}
              type="button"
              aria-pressed={region === name}
              onClick={() => {
                setRegion(name);
                map?.flyTo({ center: [lon, lat], zoom, duration: 1200 });
              }}
            >
              {t.part[name]}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

// The zoom at which the globe is a little larger than the map, its top and its Atlantic side in view. The globe grows with the latitude it is seen from.
function worldZoom(container: HTMLElement): number {
  const side = Math.min(container.clientWidth * 1.3, container.clientHeight * 1.45) || 600;
  return Math.log2((side * Math.PI * Math.cos((HOME.lat * Math.PI) / 180)) / 512);
}

function home(map: maplibregl.Map, container: HTMLElement) {
  map.flyTo({ center: [HOME.lon, HOME.lat], zoom: worldZoom(container), duration: 1200 });
}

// "Show the whole world", under the zoom buttons.
function worldButton(label: string, onClick: () => void): maplibregl.IControl {
  const group = document.createElement("div");
  group.className = "maplibregl-ctrl maplibregl-ctrl-group";
  const button = document.createElement("button");
  button.type = "button";
  button.title = label;
  button.setAttribute("aria-label", label);
  button.style.background = WORLD;
  button.addEventListener("click", onClick);
  group.append(button);
  return { onAdd: () => group, onRemove: () => group.remove() };
}
