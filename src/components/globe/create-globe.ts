import maplibregl, { type GeoJSONSource, type MapLayerMouseEvent } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  BUBBLE_COUNT,
  BUBBLE_RADIUS,
  canSpin,
  cityFeatures,
  fitGlobeZoom,
  GLOBE_STYLE_URL,
  GLOBE_ZOOM,
  type GlobeCity,
  globeStyle,
  type GlobePalette,
  paletteFor,
  SPIN,
  spansWorld,
  spunLng,
  startCenter,
} from "./globe-config";

export type GlobeWords = {
  label: string;
  zoomIn: string;
  zoomOut: string;
  fullscreen: string;
  exitFullscreen: string;
  attribution: string;
  ctrlScroll: string;
  cmdScroll: string;
  twoFingers: string;
};

export type GlobeOptions = {
  element: HTMLElement;
  // Made fullscreen by the control: the globe and its city panel together.
  frame?: HTMLElement;
  words: GlobeWords;
  onCity: (key: string | null) => void;
  // The hover tip's lines for a city or a group of cities.
  tip: (roles: number, label: string | null) => [string, string];
  tipClass?: string;
  // Known at the start (the public globe): the globe first faces their middle.
  cities?: readonly GlobeCity[];
};

export type Globe = {
  map: maplibregl.Map;
  ready: Promise<void>;
  setCities: (cities: readonly GlobeCity[]) => void;
  select: (key: string | null) => void;
  showAll: (duration?: number) => void;
  flyTo: (lng: number, lat: number, zoom: number) => void;
  stopSpin: () => void;
  destroy: () => void;
};

const SOURCE = "cities";
const FRAME_PADDING = { top: 72, bottom: 56, left: 48, right: 56 };

export const stillMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function tipBox(title: string, line: string): HTMLElement {
  const box = document.createElement("div");
  const name = document.createElement("b");
  name.textContent = title;
  const rest = document.createElement("span");
  rest.textContent = line;
  box.append(name, rest);
  return box;
}

function addLayers(map: maplibregl.Map, palette: GlobePalette) {
  map.addSource(SOURCE, {
    type: "geojson",
    data: cityFeatures([]),
    cluster: true,
    clusterRadius: 44,
    clusterMaxZoom: GLOBE_ZOOM.clusterMax,
    clusterProperties: { roles: ["+", ["get", "roles"]] },
  });
  const radius = BUBBLE_RADIUS;
  map.addLayer({
    id: "bubble-shadow",
    type: "circle",
    source: SOURCE,
    paint: {
      "circle-color": palette.ink,
      "circle-opacity": 0.1,
      "circle-blur": 0.6,
      "circle-translate": [0, 1.5],
      "circle-radius": ["+", 1.5, radius],
    },
  });
  // Groups of cities: paper with a pencil hairline. A city of its own: the red pen; the picked one soft ink.
  map.addLayer({
    id: "groups",
    type: "circle",
    source: SOURCE,
    filter: ["has", "point_count"],
    paint: {
      "circle-color": palette.surface,
      "circle-stroke-color": palette.hairline,
      "circle-stroke-width": 1,
      "circle-radius": radius,
    },
  });
  map.addLayer({
    id: "cities",
    type: "circle",
    source: SOURCE,
    filter: ["!", ["has", "point_count"]],
    paint: {
      "circle-color": palette.bubble,
      "circle-stroke-color": palette.surface,
      "circle-stroke-width": 2,
      "circle-radius": radius,
    },
  });
  map.addLayer({
    id: "picked",
    type: "circle",
    source: SOURCE,
    filter: ["==", ["get", "key"], ""],
    paint: {
      "circle-color": palette.picked,
      "circle-stroke-color": palette.surface,
      "circle-stroke-width": 3,
      "circle-radius": ["+", 2, radius],
    },
  });
  map.addLayer({
    id: "counts",
    type: "symbol",
    source: SOURCE,
    layout: {
      "text-field": BUBBLE_COUNT,
      "text-font": ["Noto Sans Bold"],
      "text-size": 11,
      "text-allow-overlap": true,
      "text-ignore-placement": true,
    },
    paint: {
      "text-color": ["case", ["has", "point_count"], palette.ink, palette.surface],
    },
  });
}

// A MapLibre globe with one bubble per city, grouped while far away. The page around it owns its panel and list.
export function createGlobe(options: GlobeOptions): Globe {
  const { element, words } = options;
  const palette = paletteFor(document.documentElement.classList.contains("dark"));
  const box = element.getBoundingClientRect();
  const first = startCenter(options.cities ?? []);
  const map = new maplibregl.Map({
    container: element,
    center: [first.lng, first.lat],
    zoom: fitGlobeZoom(box.width, box.height),
    minZoom: 0,
    maxZoom: GLOBE_ZOOM.max,
    maxPitch: 0,
    // A phone's 3x screen costs more than it shows.
    pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
    attributionControl: { compact: true },
    // Page scroll stays the page's until a click into the globe or Ctrl/⌘ asks for it.
    cooperativeGestures: true,
    locale: {
      "Map.Title": words.label,
      "NavigationControl.ZoomIn": words.zoomIn,
      "NavigationControl.ZoomOut": words.zoomOut,
      "FullscreenControl.Enter": words.fullscreen,
      "FullscreenControl.Exit": words.exitFullscreen,
      "AttributionControl.ToggleAttribution": words.attribution,
      "CooperativeGesturesHandler.WindowsHelpText": words.ctrlScroll,
      "CooperativeGesturesHandler.MacHelpText": words.cmdScroll,
      "CooperativeGesturesHandler.MobileHelpText": words.twoFingers,
    },
  });
  map.setStyle(GLOBE_STYLE_URL, {
    transformStyle: (previous, next) => globeStyle(previous, next, palette),
  });
  map.dragRotate.disable();
  map.touchZoomRotate.disableRotation();
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
  map.addControl(
    new maplibregl.FullscreenControl({ container: options.frame ?? element }),
    "top-right",
  );
  map.getCanvas().setAttribute("aria-label", words.label);

  let cities: readonly GlobeCity[] = options.cities ?? [];
  let loaded = false;
  const tip = new maplibregl.Popup({
    closeButton: false,
    closeOnClick: false,
    offset: 14,
    maxWidth: "260px",
    className: options.tipClass,
  });

  // The spin: a linear ease a second long, chained on moveend, so a user's own move simply replaces it.
  const reduced = stillMotion();
  let touched = reduced;
  let visible = true;
  let spinning = false;
  const startedAt = performance.now();
  const spin = () => {
    const state = { reduced, touched, visible, zoom: map.getZoom() };
    if (!canSpin(state) || performance.now() - startedAt > SPIN.limitMs) {
      spinning = false;
      return;
    }
    spinning = true;
    const center = map.getCenter();
    map.easeTo({
      center: [spunLng(center.lng, 1000), center.lat],
      duration: 1000,
      easing: (t) => t,
    });
  };
  const onMoveEnd = () => {
    if (spinning) spin();
  };
  map.on("moveend", onMoveEnd);
  // Ends a spin step without ending the spin for good: the globe's own moves come next.
  const halt = () => {
    const was = spinning;
    spinning = false;
    if (was) map.stop();
  };
  const stopSpin = () => {
    if (touched) return;
    touched = true;
    halt();
  };
  const canvas = map.getCanvasContainer();
  const touchEvents = ["pointerdown", "wheel", "touchstart", "keydown"] as const;
  for (const name of touchEvents) canvas.addEventListener(name, stopSpin, { passive: true });
  // Off screen or in a hidden tab, no frames at all.
  const seen = new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting) && document.visibilityState === "visible";
    if (visible && !spinning && loaded) spin();
  });
  seen.observe(element);
  const onVisibility = () => {
    visible = document.visibilityState === "visible";
    if (visible && !spinning && loaded) spin();
  };
  document.addEventListener("visibilitychange", onVisibility);

  const ready = new Promise<void>((resolve) => {
    map.on("load", () => {
      addLayers(map, palette);
      loaded = true;
      (map.getSource(SOURCE) as GeoJSONSource).setData(cityFeatures(cities));
      resolve();
      spin();
    });
  });

  map.on("click", "groups", (event: MapLayerMouseEvent) => {
    const feature = event.features?.[0];
    const id = feature?.properties?.cluster_id as number | undefined;
    if (!feature || id === undefined || feature.geometry.type !== "Point") return;
    const center = feature.geometry.coordinates as [number, number];
    void (map.getSource(SOURCE) as GeoJSONSource)
      .getClusterExpansionZoom(id)
      .then((zoom) => map.easeTo({ center, zoom: zoom + 0.25, duration: reduced ? 0 : 700 }));
  });
  map.on("click", "cities", (event: MapLayerMouseEvent) => {
    const key = event.features?.[0]?.properties?.key;
    if (typeof key === "string") options.onCity(key);
  });
  for (const layer of ["groups", "cities"]) {
    map.on("mouseenter", layer, (event: MapLayerMouseEvent) => {
      map.getCanvas().style.cursor = "pointer";
      const feature = event.features?.[0];
      if (!feature || feature.geometry.type !== "Point") return;
      const props = feature.properties ?? {};
      const label = layer === "cities" && typeof props.label === "string" ? props.label : null;
      const [title, line] = options.tip(Number(props.roles), label);
      tip
        .setLngLat(feature.geometry.coordinates as [number, number])
        .setDOMContent(tipBox(title, line))
        .addTo(map);
    });
    map.on("mouseleave", layer, () => {
      map.getCanvas().style.cursor = "";
      tip.remove();
    });
  }
  // A click or a tap into the globe hands it the wheel and one finger; leaving it, or a touch elsewhere, gives them back.
  const restore = () => map.cooperativeGestures.enable();
  const claim = () => map.cooperativeGestures.disable();
  const outside = (event: PointerEvent) => {
    if (event.target instanceof Node && !element.contains(event.target)) restore();
  };
  map.on("mousedown", claim);
  map.on("click", claim);
  element.addEventListener("mouseleave", restore);
  document.addEventListener("pointerdown", outside, { passive: true });

  // The whole globe, facing the jobs' middle; it spins on from there unless someone has taken hold of it.
  const whole = (duration: number) => {
    halt();
    const rect = element.getBoundingClientRect();
    const center = startCenter(cities);
    map.once("moveend", () => {
      if (loaded) spin();
    });
    map.easeTo({
      center: [center.lng, center.lat],
      zoom: fitGlobeZoom(rect.width, rect.height),
      duration: reduced ? 0 : duration,
    });
  };

  return {
    map,
    ready,
    setCities(next) {
      cities = next;
      if (loaded) (map.getSource(SOURCE) as GeoJSONSource).setData(cityFeatures(next));
    },
    select(key) {
      if (loaded) map.setFilter("picked", ["==", ["get", "key"], key ?? ""]);
    },
    showAll(duration = 700) {
      const points = cities.map((city) => [city.lng, city.lat] as [number, number]);
      if (points.length === 0 || spansWorld(points)) {
        whole(duration);
        return;
      }
      halt();
      const bounds = new maplibregl.LngLatBounds();
      for (const point of points) bounds.extend(point);
      map.fitBounds(bounds, {
        padding: FRAME_PADDING,
        maxZoom: GLOBE_ZOOM.city,
        duration: reduced ? 0 : duration,
      });
    },
    flyTo(lng, lat, zoom) {
      stopSpin();
      const target = {
        center: [lng, lat] as [number, number],
        zoom: Math.max(map.getZoom(), zoom),
      };
      if (reduced) map.jumpTo(target);
      else map.flyTo({ ...target, duration: 1200, essential: false });
    },
    stopSpin,
    destroy() {
      for (const name of touchEvents) canvas.removeEventListener(name, stopSpin);
      element.removeEventListener("mouseleave", restore);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("visibilitychange", onVisibility);
      seen.disconnect();
      tip.remove();
      map.remove();
    },
  };
}
