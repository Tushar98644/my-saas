import type { LayerSpecification, StyleSpecification } from "maplibre-gl";

// Positron's calm layout in the site's tints (site-v2.css --sky, --mint, --sand, --ink-2, --ink-3).
export const LAND = "#f4f1ea";
const WATER = "#cfe0ec";
const WATER_EDGE = "#b8d0e2";
const WATER_INK = "#5a7c95";
const PARK = "#dcebdf";
const WOOD = "#e1ece0";
const TOWN = "#eeeae2";
const BUILDING = "#e9e4da";
const BUILDING_EDGE = "#ddd6c9";
const CASING = "#e2dccf";
const FAINT_ROAD = "rgba(255, 255, 255, 0.9)";
const BORDER = "#a9b6ad";
const SOFT_BORDER = "#c9d1cb";
const INK_2 = "#4d5651";
const INK_3 = "#7a817c";
const HALO = "rgba(244, 241, 234, 0.9)";

type Rule = { type: LayerSpecification["type"]; id: RegExp; paint: Record<string, unknown> };

// First match wins, so the narrower patterns come first.
const RULES: readonly Rule[] = [
  { type: "background", id: /^background$/, paint: { "background-color": LAND } },
  { type: "fill", id: /^water/, paint: { "fill-color": WATER } },
  { type: "line", id: /^waterway/, paint: { "line-color": WATER_EDGE } },
  { type: "fill", id: /^park/, paint: { "fill-color": PARK } },
  { type: "fill", id: /^landcover_wood/, paint: { "fill-color": WOOD } },
  { type: "fill", id: /^landuse_residential/, paint: { "fill-color": TOWN } },
  {
    type: "fill",
    id: /^building/,
    paint: { "fill-color": BUILDING, "fill-outline-color": BUILDING_EDGE },
  },
  { type: "fill", id: /pier$/, paint: { "fill-color": LAND } },
  { type: "line", id: /pier$/, paint: { "line-color": LAND } },
  { type: "line", id: /casing$/, paint: { "line-color": CASING } },
  { type: "line", id: /subtle$/, paint: { "line-color": FAINT_ROAD } },
  { type: "line", id: /^boundary_2/, paint: { "line-color": BORDER } },
  { type: "line", id: /^boundary/, paint: { "line-color": SOFT_BORDER } },
  {
    type: "symbol",
    id: /^water/,
    paint: { "text-color": WATER_INK, "text-halo-color": "rgba(207, 224, 236, 0.7)" },
  },
  {
    type: "symbol",
    id: /^label_(country|city|town|village)/,
    paint: { "text-color": INK_2, "text-halo-color": HALO, "icon-opacity": 0.4 },
  },
  { type: "symbol", id: /^label_/, paint: { "text-color": INK_3, "text-halo-color": HALO } },
  { type: "symbol", id: /^(highway-name|airport)/, paint: { "text-color": INK_3 } },
];

function tintLayer(layer: LayerSpecification): LayerSpecification {
  const rule = RULES.find((item) => item.type === layer.type && item.id.test(layer.id));
  if (!rule) return layer;
  return { ...layer, paint: { ...layer.paint, ...rule.paint } } as LayerSpecification;
}

// For map.setStyle's transformStyle: tinted before the first frame, with no extra request.
export function tintStyle(
  _previous: StyleSpecification | undefined,
  next: StyleSpecification,
): StyleSpecification {
  return { ...next, layers: next.layers.map(tintLayer) };
}
