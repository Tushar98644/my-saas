// Of two classes that set the same thing the later one stays ("px-4 px-6" is "px-6"), so a component's own look can be
// changed from outside. As tailwind-merge does, for the classes this site uses (merge-classes.test.ts compares the two on
// each of them), in a tenth of its size.

const words = (group: string, list: string) =>
  list.split(" ").map((word): [string, string] => [word, group]);

const WHOLE = new Map([
  ...words(
    "display",
    "block inline inline-block flex inline-flex grid inline-grid table table-cell table-row contents list-item flow-root hidden",
  ),
  ...words("position", "static fixed absolute relative sticky"),
  ...words("visibility", "visible invisible collapse"),
  ...words("font-style", "italic not-italic"),
  ...words("case", "uppercase lowercase capitalize normal-case"),
  ...words("line", "underline overline line-through no-underline"),
  ...words("sr", "sr-only not-sr-only"),
  ...words("ellipsis", "truncate text-ellipsis text-clip"),
  ...words("isolation", "isolate isolation-auto"),
  ...words("wrap", "wrap-anywhere wrap-break-word wrap-normal"),
  ...words("flex-direction", "flex-row flex-row-reverse flex-col flex-col-reverse"),
  ...words("flex-wrap", "flex-wrap flex-nowrap flex-wrap-reverse"),
  ...words("text-align", "text-left text-center text-right text-justify text-start text-end"),
  ...words("text-wrap", "text-balance text-pretty text-wrap text-nowrap"),
  ...words("inset-ring-w", "inset-ring"),
  ...words("ring-inset", "ring-inset"),
  ...["container", "@container"].map((name): [string, string] => [name, name]),
]);

// What a class sets, by the way its name starts; a name in several parts comes before the shorter one.
const STARTS =
  "inset-x inset-y inset top right bottom left order rotate translate-x translate-y translate scale-x scale-y scale origin aspect basis grow shrink flex col-start col-end col row-start row-end row grid-cols grid-rows grid-flow auto-cols auto-rows gap-x gap-y gap space-x space-y place-items place-content place-self items justify-items justify-self justify content self mx my mt mr mb ml m px py pt pr pb pl p min-w max-w min-h max-h w h size line-clamp leading tracking break list whitespace text underline-offset decoration bg from via to rounded-tl rounded-tr rounded-bl rounded-br rounded-t rounded-r rounded-b rounded-l rounded border-x border-y border-t border-r border-b border-l border divide-x divide-y divide outline-offset outline inset-shadow shadow inset-ring ring font opacity mix-blend blur backdrop-blur duration delay ease transition animate accent appearance cursor pointer-events resize scroll-mt scroll-mb scroll-mx scroll-my scroll-m scroll-pt scroll-pb scroll-p select touch will-change fill stroke object overflow-x overflow-y overflow overscroll-x overscroll-y overscroll float clear z align box-decoration field-sizing"
    .split(" ")
    .sort((a, b) => b.length - a.length);

const BOX = (name: string) => ({
  [name]: [..."xytrbl"].map((side) => name + side),
  [`${name}x`]: [`${name}r`, `${name}l`],
  [`${name}y`]: [`${name}t`, `${name}b`],
});
const EDGES = (kind: string) => ({
  [`border-${kind}`]: [..."xytrbl"].map((side) => `border-${side}-${kind}`),
  [`border-x-${kind}`]: [`border-r-${kind}`, `border-l-${kind}`],
  [`border-y-${kind}`]: [`border-t-${kind}`, `border-b-${kind}`],
});
const CORNERS = ["rounded-tl", "rounded-tr", "rounded-br", "rounded-bl"];

// What else a class settles: "p-4" also what "px-2" before it said.
const ALSO: Record<string, string[]> = {
  ...BOX("p"),
  ...BOX("m"),
  ...EDGES("w"),
  ...EDGES("color"),
  inset: ["inset-x", "inset-y", "top", "right", "bottom", "left"],
  "inset-x": ["right", "left"],
  "inset-y": ["top", "bottom"],
  size: ["w", "h"],
  gap: ["gap-x", "gap-y"],
  flex: ["basis", "grow", "shrink"],
  overflow: ["overflow-x", "overflow-y"],
  overscroll: ["overscroll-x", "overscroll-y"],
  translate: ["translate-x", "translate-y"],
  "line-clamp": ["display", "overflow"],
  "text-size": ["leading"],
  rounded: ["rounded-t", "rounded-r", "rounded-b", "rounded-l", ...CORNERS],
  "rounded-t": [CORNERS[0]!, CORNERS[1]!],
  "rounded-r": [CORNERS[1]!, CORNERS[2]!],
  "rounded-b": [CORNERS[2]!, CORNERS[3]!],
  "rounded-l": [CORNERS[3]!, CORNERS[0]!],
};

// A number or a length, not a colour: "2", "[1.5px]", "[calc(…)]".
const LENGTH = /^(\d|\[(-?[\d.]|calc|clamp|min|max|length))/;
const LINE = /^(solid|dashed|dotted|double|hidden|none)$/;

function groupOf(name: string): string | null {
  const whole = WHOLE.get(name);
  if (whole) return whole;
  if (name[0] === "[") return /^\[[\w-]+(?=:)/.exec(name)?.[0] ?? null;
  const plain = name[0] === "-" ? name.slice(1) : name;
  const start = STARTS.find((each) => plain === each || plain.startsWith(`${each}-`));
  if (!start) return null;
  const value = plain.slice(start.length + 1);
  const size = value === "" || LENGTH.test(value);
  switch (start) {
    case "text":
      return size || /^(xs|sm|base|lg|\d?xl)(\/|$)/.test(value) ? "text-size" : "text-color";
    case "font":
      return /^(\[(\d|inherit)|thin|light|normal|medium|semibold|bold|black)/.test(value)
        ? "font-weight"
        : "font";
    case "bg":
      if (/^(none|linear|gradient|radial|\[url|\[image)/.test(value)) return "bg-image";
      if (/^(center|top|bottom|left|right|\[position)/.test(value)) return "bg-position";
      if (/^(auto|cover|contain|\[length|\[size)/.test(value)) return "bg-size";
      return /^(no-)?repeat/.test(value) ? "bg-repeat" : "bg-color";
    case "border":
    case "divide":
    case "outline":
      if (LINE.test(value)) return `${start}-line`;
    // falls through
    case "ring":
    case "inset-ring":
    case "stroke":
    case "border-x":
    case "border-y":
    case "border-t":
    case "border-r":
    case "border-b":
    case "border-l":
      return `${start}-${size ? "w" : "color"}`;
    case "content":
      return /^(\[|\(|none)/.test(value) ? start : "align-content";
    case "object":
      return /^(contain|cover|fill|none|scale)/.test(value) ? "object-fit" : start;
    // A shadow by a name of our own counts apart from the others, as it does for tailwind-merge.
    case "shadow":
    case "inset-shadow":
      return /^(\[var|card|control|float|key|page|pressed)/.test(value) ? `${start}-own` : start;
    case "decoration":
      if (LINE.test(value)) return "decoration-line";
      return size || value[0] === "(" ? "decoration-w" : "decoration-color";
    case "animate":
      return /^(\[|none|spin|ping|pulse|bounce)/.test(value) ? start : null;
    default:
      return start;
  }
}

// "max-sm:hover:px-4" is its variants, in any order, and the class itself.
function parts(name: string): [string, string] {
  let depth = 0;
  let from = 0;
  const variants: string[] = [];
  for (let at = 0; at < name.length; at++) {
    const char = name[at];
    if (char === "[" || char === "(") depth++;
    else if (char === "]" || char === ")") depth--;
    else if (char === ":" && !depth) {
      variants.push(name.slice(from, at));
      from = at + 1;
    }
  }
  const own = name.slice(from);
  const strong = own.startsWith("!") || own.endsWith("!");
  return [
    `${variants.length > 1 ? variants.sort().join(":") : variants}${strong ? "!" : ""}|`,
    own.replace(/^!|!$/g, ""),
  ];
}

const done = new Map<string, string>();

export function mergeClasses(names: string): string {
  const known = done.get(names);
  if (known !== undefined) return known;
  const settled = new Set<string>();
  const kept: string[] = [];
  for (const name of names.split(/\s+/).reverse()) {
    if (!name) continue;
    const [when, own] = parts(name);
    const group = groupOf(own);
    if (group) {
      if (settled.has(when + group)) continue;
      settled.add(when + group);
      for (const also of ALSO[group] ?? []) settled.add(when + also);
    }
    kept.push(name);
  }
  const merged = kept.reverse().join(" ");
  if (done.size > 2_000) done.clear();
  done.set(names, merged);
  return merged;
}
