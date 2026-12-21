import { citiesNamed, cityKey } from "@/features/jobs/lib/geo/cities";
import { foldCase } from "@/features/tailor/lib/tokens";

// Company and person names, compared strictly: when unsure, the answer is no (a wrong founder is worse than none).

const LEGAL =
  /[\s,]+(?:inc|incorporated|llc|ltd|limited|gmbh|ag|se|sa|sas|sarl|srl|spa|bv|nv|ab|as|aps|oy|plc|corp|corporation|company|co|kg|holding|holdings|pty|pte|pvt)\.?$/i;

const fold = (text: string) =>
  foldCase(text.normalize("NFKD").replace(/\p{M}+/gu, ""))
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

export const compact = (text: string) => fold(text).replace(/ /g, "");

// The name without its legal form: "1KOMMA5° Technology GmbH" -> "1KOMMA5° Technology".
export function coreName(name: string): string {
  // "3 Day Blinds (Sales)" is a part of 3 Day Blinds.
  let out = name.replace(/\s*\([^()]*\)\s*$/, "").trim() || name.trim();
  for (;;) {
    const next = out
      .replace(/\s+&\s*$/, "")
      .replace(LEGAL, "")
      .trim();
    if (!next || next === out) return out;
    out = next;
  }
}

export const sameName = (a: string, b: string) => {
  const left = compact(coreName(a));
  return left !== "" && left === compact(coreName(b));
};

// The company's name, as whole words, inside a title or a site name.
export function mentions(text: string, name: string): boolean {
  const want = fold(coreName(name));
  if (!want) return false;
  return (
    ` ${fold(text)} `.includes(` ${want} `) ||
    fold(text).split(" ").includes(want.replace(/ /g, ""))
  );
}

const PARTICLES = new Set(
  "de del della der den di da dos du van von la le el al bin ben ter ten af av y e".split(" "),
);
// Words that start headings, titles and places, never a person's name in a team list.
const NOT_NAMES = new Set(
  (
    "a about academy account advisor advisory advisors all an and apply as associate at award awards back blog board book " +
    "brand build building business capital careers case chief co code cofounder community company contact cookie " +
    "customer customers data demo design designer developer development digital director download engineer engineering " +
    "enterprise executive explore financial find follow for founder founders founding from general get global go group " +
    "growth head health help hiring home how human in inc international investor investors job jobs join labs latest " +
    "lead leadership learn legal life linkedin llc login ltd manager managing marketing media meet member mission more " +
    "new news next of officer open operations our out people partner partners platform policy president press previous " +
    "principal privacy product products program project read request resources sales san saint santa schedule science " +
    "scientist security see senior series service services sign software solutions staff start story strategy studio " +
    "studios subscribe success support talk team tech technical technology terms the to twitter united university us " +
    "value values venture ventures vice view vision visit vp watch we welcome what who why with work works your"
  ).split(" "),
);

// "Ada Lovelace", "J. R. Smith", "Ludwig van der Berg": 2 to 5 words, each a name, an initial or a particle.
export function personName(text: string): string | null {
  const name = text
    .replace(/\s+/g, " ")
    .replace(/^(?:dr|prof|mr|mrs|ms)\.?\s+/i, "")
    .replace(/,\s*(?:ph\.?\s?d\.?|m\.?d\.?|mba|jd|msc)\.?$/i, "")
    .trim();
  if (name.length < 5 || name.length > 50) return null;
  const words = name.split(" ");
  if (words.length < 2 || words.length > 5) return null;
  let full = 0;
  for (const [i, word] of words.entries()) {
    if (NOT_NAMES.has(fold(word))) return null;
    if (/^\p{Lu}\.?$/u.test(word)) continue;
    if (i > 0 && PARTICLES.has(word.toLowerCase())) continue;
    if (!/^(?:\p{Lu}['’])?\p{Lu}\p{Ll}[\p{L}'’]*(?:-\p{Lu}[\p{L}'’]+)*$/u.test(word)) return null;
    full++;
  }
  // "J. R. Smith" has one whole word, its surname; "Plan B" does not start with an initial.
  const surname = full === 1 && /^\p{Lu}\.$/u.test(words[0]!) && words.at(-1)!.length > 2;
  if ((full < 2 && !surname) || citiesNamed(cityKey(name)).length > 0) return null;
  return name;
}

const ROLE_WORDS = new Set(
  (
    "founder cofounder co and ceo cto coo cfo cpo cmo cso cro cio ciso chief executive technology technical operating " +
    "operations product financial finance marketing scientific science revenue commercial strategy growth people design " +
    "creative medical information security officer president chairman chairwoman chairperson chair managing director"
  ).split(" "),
);
const ACRONYM = /^(?:ceo|cto|coo|cfo|cpo|cmo|cso|cro|cio|ciso)$/;

// A founder's role, tidied ("CO-FOUNDER & CEO" -> "Co-founder and CEO"), or null when the text says anything more
// than a role here: "Founder, Other Company" and "Founding Engineer" are not this company's founder.
export function founderRole(text: string, company: string): string | null {
  let role = text.replace(/\s+/g, " ").trim();
  if (role.length < 7 || role.length > 90) return null;
  const at = /^(.*?founder.*?)(?:\s*,\s*|\s+(?:of|at|@)\s+)([^,]+)$/i.exec(role);
  if (at && sameName(at[2]!, company)) role = at[1]!;
  const words = fold(role.replace(/co[\s‐‑-]?founder/gi, "cofounder")).split(" ");
  if (!words.some((word) => word === "founder" || word === "cofounder")) return null;
  if (words.some((word) => !ROLE_WORDS.has(word))) return null;
  const tidy = role
    .replace(/co[\s‐‑-]?founder/gi, "Cofounder")
    .replace(/\s*(?:[,/|+•·–—]|&|\band\b)\s*/gi, ", ")
    .split(", ")
    .filter(Boolean)
    .map((part) =>
      part
        .toLowerCase()
        .split(" ")
        .map((word) => (ACRONYM.test(word) ? word.toUpperCase() : word))
        .join(" "),
    )
    .map((part) => part.replace("cofounder", "co-founder"));
  const joined = tidy.length > 1 ? `${tidy.slice(0, -1).join(", ")} and ${tidy.at(-1)}` : tidy[0]!;
  return joined[0]!.toUpperCase() + joined.slice(1);
}

// A public profile in one clean form, or null: a person's LinkedIn page or X account, nothing else.
export function profileUrl(href: string): string | null {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol)) return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (host === "linkedin.com" || /^[a-z]{2}\.linkedin\.com$/.test(host)) {
    const id = /^\/in\/([^/]{3,100})\/?$/.exec(url.pathname)?.[1];
    return id && /^[\w%-]+$/.test(id) ? `https://www.linkedin.com/in/${id}` : null;
  }
  if (host === "x.com" || host === "twitter.com") {
    const id = /^\/([A-Za-z0-9_]{1,15})\/?$/.exec(url.pathname)?.[1];
    return id && !/^(?:home|share|intent|search|i)$/i.test(id) ? `https://x.com/${id}` : null;
  }
  return null;
}
