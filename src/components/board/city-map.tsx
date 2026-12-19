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
import m from "./map.module.css";
import type { PlaceCity } from "./types";
import { useBoardMap, useBoardWords } from "./words";

const SEA = "#dfe6ef";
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

// The base map, quieter: white land, a pale sea, English names, and no cities of its own until a person is close, as
// the cities here are ours.
function quiet(style: StyleSpecification): StyleSpecification {
  const layers = style.layers.map((layer): LayerSpecification => {
    if (layer.type === "background") return { ...layer, paint: { "background-color": LAND } };
    if (layer.type === "fill" && /^water/.test(layer.id))
      return { ...layer, paint: { ...layer.paint, "fill-color": SEA } };
    if (layer.type === "line" && /^boundary/.test(layer.id))
      return { ...layer, paint: { ...layer.paint, "line-color": "#c3cad5" } };
    if (layer.type === "symbol") {
      const near = /^label_(city|town|village|other)/.test(layer.id);
      const named = layer.layout?.["text-field"] !== undefined && !/shield|highway/.test(layer.id);
      return {
        ...layer,
        ...(near ? { minzoom: Math.max(layer.minzoom ?? 0, 8) } : {}),
        layout: {
          ...layer.layout,
          ...(named ? { "text-field": ["coalesce", ["get", "name:en"], ["get", "name"]] } : {}),
        },
        paint: {
          ...layer.paint,
          "text-color": "#737b88",
          "text-halo-color": "rgba(255,255,255,0.9)",
        },
      } as LayerSpecification;
    }
    return layer;
  });
  return { ...style, projection: { type: "globe" }, layers };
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

// lines: what the card over a city says under its name.
function tipOf(city: PlaceCity, lines: string[]): HTMLElement {
  const box = document.createElement("div");
  box.className = m.tip!;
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
  const { count, n } = useBoardWords();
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
  const latest = useRef({ cities, onPick, linesOf, n, world: t.world });
  useEffect(() => {
    latest.current = { cities, onPick, linesOf, n, world: t.world };
  });

  useEffect(() => {
    const container = box.current;
    if (!container) return;
    let made: maplibregl.Map | null = null;
    let off = false;
    void (async () => {
      const res = await fetch(GLOBE_STYLE_URL);
      if (!res.ok) throw new Error(`map style ${res.status}`);
      const style = quiet((await res.json()) as StyleSpecification);
      if (off) return;
      made = new maplibregl.Map({
        container,
        style,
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
      it.on("load", () => {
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
    })().catch(() => {
      // No WebGL, or the base map is unreachable: the list beside it has every city.
      if (!off) setFailed(true);
    });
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
      <div ref={box} className={m.canvas} />
      {failed ? (
        <p className={m.noMap}>{t.noMap}</p>
      ) : (
        <div className={m.regions} role="group" aria-label={t.goTo}>
          {REGIONS.map(({ id: name, lon, lat, zoom }) => (
            <button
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
  button.className = m.world!;
  button.addEventListener("click", onClick);
  group.append(button);
  return { onAdd: () => group, onRemove: () => group.remove() };
}
