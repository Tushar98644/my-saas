import type { StyleSpecification } from "maplibre-gl";
import { describe, expect, it } from "vitest";
import { LAND, tintStyle } from "./map-tint";

const style: StyleSpecification = {
  version: 8,
  sources: { openmaptiles: { type: "vector", url: "https://example.test/tiles.json" } },
  layers: [
    { id: "background", type: "background", paint: { "background-color": "rgb(242,243,240)" } },
    {
      id: "water",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "water",
      paint: { "fill-antialias": true, "fill-color": "rgb(194, 200, 202)" },
    },
    {
      id: "water_name_point_label",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "water_name",
      layout: { "text-field": "{name}" },
      paint: { "text-color": "#495e91" },
    },
    {
      id: "railway",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      paint: { "line-color": "#dddddd" },
    },
  ],
};

describe("tintStyle", () => {
  const [land, water, label, rail] = tintStyle(undefined, style).layers;

  it("tints the land and water and keeps the layer's other paint", () => {
    expect(land?.paint).toEqual({ "background-color": LAND });
    expect(water?.paint).toMatchObject({ "fill-antialias": true });
    expect(water?.paint).not.toMatchObject({ "fill-color": "rgb(194, 200, 202)" });
  });

  it("matches a rule only on its layer type", () => {
    expect(label?.paint).not.toHaveProperty("fill-color");
    expect(label?.paint).not.toMatchObject({ "text-color": "#495e91" });
    expect(label?.layout).toEqual({ "text-field": "{name}" });
  });

  it("leaves a layer no rule names as it was", () => {
    expect(rail).toBe(style.layers[3]);
  });
});
