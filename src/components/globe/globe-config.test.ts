import type { StyleSpecification } from "maplibre-gl";
import { describe, expect, it } from "vitest";
import type { MapPin } from "@/lib/job-feed/types";
import {
  canSpin,
  cityFeatures,
  citiesFromPins,
  fitGlobeZoom,
  GLOBE_PALETTE,
  GLOBE_ZOOM,
  globeStyle,
  shortCount,
  spansWorld,
  spunLng,
  startCenter,
} from "./globe-config";

const pin = (name: string, city: string, country: string, roles: number, lng = 0, lat = 0) =>
  ({
    name,
    lat,
    lng,
    city: { name: city, country, admin: "" },
    roles,
    total: roles,
    hiring: roles > 2,
  }) satisfies MapPin;

const style: StyleSpecification = {
  version: 8,
  sources: { openmaptiles: { type: "vector", url: "https://example.test/tiles.json" } },
  layers: [
    { id: "background", type: "background", paint: { "background-color": "#fff" } },
    {
      id: "water",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "water",
      paint: { "fill-antialias": true, "fill-color": "#abc" },
    },
    {
      id: "label_city",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "place",
      minzoom: 1,
      layout: { "text-field": "{name}" },
    },
    {
      id: "highway-name",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "transportation_name",
      minzoom: 13,
      layout: { "text-field": "{name}" },
    },
  ],
};

describe("globeStyle", () => {
  it("turns the style into a globe with a soft sky", () => {
    const next = globeStyle(undefined, style);
    expect(next.projection).toEqual({ type: "globe" });
    expect(next.sky?.["sky-color"]).toBe(GLOBE_PALETTE.light.sky);
    expect(globeStyle(undefined, style, GLOBE_PALETTE.dark).sky?.["sky-color"]).toBe(
      GLOBE_PALETTE.dark.sky,
    );
  });

  it("paints paper land and a blue-grey watercolour sea, keeping the layer's other paint", () => {
    const layers = globeStyle(undefined, style).layers;
    const land = layers.find((layer) => layer.id === "background");
    const sea = layers.find((layer) => layer.id === "water");
    expect(land?.paint).toEqual({ "background-color": GLOBE_PALETTE.light.land });
    expect(sea?.paint).toEqual({ "fill-antialias": true, "fill-color": GLOBE_PALETTE.light.sea });
  });

  it("holds every label back until the globe is a country, and never earlier than its own zoom", () => {
    const layers = globeStyle(undefined, style).layers;
    expect(layers.find((layer) => layer.id === "label_city")?.minzoom).toBe(GLOBE_ZOOM.labels);
    expect(layers.find((layer) => layer.id === "highway-name")?.minzoom).toBe(13);
    expect(layers.find((layer) => layer.id === "background")?.minzoom).toBeUndefined();
  });
});

describe("citiesFromPins", () => {
  it("makes one city per place, its companies biggest first, the cities biggest first", () => {
    const cities = citiesFromPins(
      [
        pin("Acme", "Berlin", "DE", 2, 13.4, 52.5),
        pin("Zeta", "Paris", "FR", 9, 2.35, 48.85),
        pin("Bolt", "Berlin", "DE", 5, 13.4, 52.5),
        pin("Aero", "Berlin", "DE", 5, 13.4, 52.5),
      ],
      (city) => `${city.name}, ${city.country}`,
    );
    expect(cities.map((city) => [city.label, city.roles])).toEqual([
      ["Berlin, DE", 12],
      ["Paris, FR", 9],
    ]);
    expect(cities[0]?.companies?.map((company) => company.name)).toEqual(["Aero", "Bolt", "Acme"]);
    expect(cities[0]?.companies?.[2]?.hiring).toBe(false);
  });

  it("keeps two cities of one name apart", () => {
    const cities = citiesFromPins(
      [
        pin("A", "Portland", "US", 1),
        {
          ...pin("B", "Portland", "US", 1),
          city: { name: "Portland", country: "US", admin: "ME" },
        },
      ],
      (city) => city.name,
    );
    expect(cities).toHaveLength(2);
  });

  it("gives the globe a point per city", () => {
    const [city] = citiesFromPins([pin("A", "Lagos", "NG", 3, 3.4, 6.5)], (c) => c.name);
    const features = cityFeatures(city ? [city] : []).features;
    expect(features[0]?.geometry.coordinates).toEqual([3.4, 6.5]);
    expect(features[0]?.properties).toMatchObject({ roles: 3, label: "Lagos" });
  });
});

describe("the globe's view", () => {
  it("fits the globe to the box's short side, within bounds", () => {
    expect(fitGlobeZoom(1200, 600)).toBe(fitGlobeZoom(600, 900));
    expect(fitGlobeZoom(320, 360)).toBeLessThan(fitGlobeZoom(1200, 640));
    expect(fitGlobeZoom(10, 10)).toBe(0);
    expect(fitGlobeZoom(10_000, 10_000)).toBe(2.4);
  });

  it("faces the jobs' weighted middle, across the date line too", () => {
    expect(startCenter([])).toEqual({ lng: 10, lat: 25 });
    expect(
      startCenter([
        { lng: 170, lat: 30, roles: 1 },
        { lng: -170, lat: 30, roles: 1 },
      ]).lng,
    ).toBe(180);
    const center = startCenter([
      { lng: -74, lat: 40.7, roles: 900 },
      { lng: 13.4, lat: 52.5, roles: 100 },
    ]);
    expect(center.lng).toBeLessThan(-50);
    expect(center.lat).toBeGreaterThan(30);
  });

  it("shows a world of points as the whole globe and frames a region", () => {
    expect(
      spansWorld([
        [-122, 37],
        [13, 52],
      ]),
    ).toBe(true);
    expect(
      spansWorld([
        [-122, 37],
        [-74, 40],
      ]),
    ).toBe(false);
    expect(spansWorld([[0, 0]])).toBe(false);
  });
});

describe("the spin", () => {
  const still = { reduced: false, touched: false, visible: true, zoom: 1 };
  it("spins only an untouched, visible globe, with motion allowed", () => {
    expect(canSpin(still)).toBe(true);
    expect(canSpin({ ...still, reduced: true })).toBe(false);
    expect(canSpin({ ...still, touched: true })).toBe(false);
    expect(canSpin({ ...still, visible: false })).toBe(false);
    expect(canSpin({ ...still, zoom: GLOBE_ZOOM.spinMax })).toBe(false);
  });

  it("turns a little each second and wraps at the date line", () => {
    expect(spunLng(10, 1000)).toBe(7);
    expect(spunLng(-179, 1000)).toBe(178);
  });
});

it("writes big counts short, like the bubbles", () => {
  expect(shortCount(727)).toBe("727");
  expect(shortCount(1234)).toBe("1.2k");
  expect(shortCount(15_400)).toBe("15k");
});
