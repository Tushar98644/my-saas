import { citiesNamed, cityKey } from "@/features/jobs/lib/geo/cities";
import { foldCase } from "@/features/tailor/lib/tokens";

// Company and person names, compared strictly: when unsure, the answer is no (a wrong founder is worse than none).

const LEGAL =
  /[\s,]+(?:inc|incorporated|llc|ltd|limited|gmbh|ag|se|sa|sas|sarl|srl|spa|bv|nv|ab|as|aps|oy|plc|corp|corporation|company|co|kg|holding|holdings|pty|pte|pvt)\.?$/i;

const fold = (text: string) =>
  foldCase(text.normalize("NFKD").replace(/\p{M}+/gu, ""))
    .replace(/ł/g, "l")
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
    "aesthetician analyst architect artist assistant attorney aufsichtsrat broker center certified coach das dentist discover dog grunder licensed marketer nurse observer orthopedic phds " +
    "physician professor provider recruiter registered risk specialist spine surgeon teacher technician therapist trust trustee veterinarian " +
    "agency analytics brands chair clients compute consulting desk dynamics entertainment exec games index indexes industries " +
    "interactive networks notable overview pharma restaurant robotics signal square studies study systems therapeutics " +
    "trader trading " +
    "across address africa after air alumni army although america asia bank based because before best better beyond big bio brothers built church cloud " +
    "college consultant copyright core culture day days driven easy email energy europe every family fast first force foundation free friends " +
    "full fund great headquarters history holdings important information inspired institute internet into is it key last " +
    "like links location locations made make milestones mobile number office offices online phone pioneering possible power " +
    "powered profile proud quick real registration reserved rights school simple since sisters smart then through time " +
    "timeline together trusted use using veteran veterans web when while world year years " +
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

// "J.", "J.R.", "TJ".
const INITIALS = /^(?:(?:\p{Lu}\.){1,2}|[A-Z]J|J[A-Z])$/u;
const CREDENTIAL = String.raw`(?:(?:Ph|Pharm|Psy|Ed)\.?\s?D\.?|M\.?\s?D\.?|D\.?O\.?|MSc|BSc|[A-Z]{3,6})`;
const CREDENTIALS = new RegExp(
  String.raw`(?:,\s*${CREDENTIAL}(?:[/, ]+${CREDENTIAL})*|\s+(?:Ph\.?D\.?|M\.?D\.?|MBA|CPA|FRS))$`,
);

// "Ada Lovelace", "J. R. Smith", "Ludwig van der Berg": 2 to 5 words, each a name, an initial or a particle. Titles,
// degrees and nicknames are left out ("Prof. Dr. Ada 'Ace' Lovelace, PhD").
export function personName(text: string): string | null {
  // "ADA LOVELACE" is Ada Lovelace.
  if (/^\p{Lu}{2,}(?:[ '’-]\p{Lu}{2,}){1,3}$/u.test(text) && !text.includes("AI"))
    text = text.toLowerCase().replace(/(?<!\p{L})\p{L}/gu, (letter) => letter.toUpperCase());
  const name = text
    .slice(0, 120)
    .replace(/\s+/g, " ")
    .trim()
    .replace(
      /^(?:(?:(?:dr|prof|professor|mr|mrs|ms|sir|ing)\b\.?|(?:med|rer|nat|habil)\.)[\s-]*)+(?=\p{Lu})/iu,
      "",
    )
    .replace(/[\s,;]+$/, "")
    .replace(CREDENTIALS, "")
    .replace(/\s(?:["“‘'(])\p{Lu}[\p{L} .]{1,15}(?:["”’')])(?=\s)/u, "")
    .trim();
  if (name.length < 5 || name.length > 50) return null;
  const words = name.split(" ");
  if (words.length < 2 || words.length > 5) return null;
  let full = 0;
  for (const [i, word] of words.entries()) {
    if (NOT_NAMES.has(fold(word)) || /['’]s?$/.test(word)) return null;
    if (/^\p{Lu}$/u.test(word) || INITIALS.test(word)) continue;
    if (i > 0 && PARTICLES.has(word.toLowerCase())) continue;
    if (!/^(?:\p{Lu}['’])?\p{Lu}\p{Ll}[\p{L}'’]*(?:-\p{Lu}[\p{L}'’]+)*$/u.test(word)) return null;
    full++;
  }
  // "J. R. Smith" has one whole word, its surname; "Plan B" does not start with an initial.
  const surname = full === 1 && INITIALS.test(words[0]!) && words.at(-1)!.length > 2;
  if ((full < 2 && !surname) || citiesNamed(cityKey(name)).length > 0) return null;
  return name;
}

const ROLE_WORDS = new Set(
  (
    "founder cofounder co and ceo cto coo cfo cpo cmo cso cro cio ciso cco chief executive technology technical operating " +
    "operations product financial finance marketing scientific science revenue commercial strategy growth people design " +
    "creative medical information security officer president chairman chairwoman chairperson chair managing director " +
    "administrative ai architect board business clinical customer data development engineer engineering experience general " +
    "head innovation investment lead legal manager member of owner partner principal research sales senior software " +
    "strategic sustainability tech vice vp"
  ).split(" "),
);
const ACRONYM = /\b(?:c[a-z]o|ciso|ai|vp)\b/g;

// A founder's role as other languages write it (German, French, Spanish, Portuguese, Italian, Dutch, Nordic).
const FOUNDER_WORDS: readonly [RegExp, string][] = [
  [
    /\b(?:(?:mit|co)[\s-]?(?:be)?gr(?:ü|ue)nder(?:[:*_]?in)?|co[\s-]?fondat(?:eur|rice|ore)|(?:co[\s-]?|s[oó]ci[oa][\s-])funda(?:dor|dora)|socio fondatore|med[\s-]?(?:grundare|gründer|stifter|grundlægger|grunnlegger)|mede[\s-]?oprichter)\b/gi,
    "Co-founder",
  ],
  [
    /\b(?:(?:be)?gr(?:ü|ue)nder(?:[:*_]?in)?|fondat(?:eur|rice|ore)|funda(?:dor|dora)|grundare|stifter|grundlægger|grunnlegger|oprichter)\b/gi,
    "Founder",
  ],
  [/\bgeschäftsführer(?:[:*_]?in)?\b/gi, "managing director"],
  [/\bdirect(?:eur général|rice générale)\b|\bVD\b/gi, "CEO"],
  [/\bprésidente?\b/gi, "president"],
  [/\s(?:und|et|y|e|och|og|en)\s/gi, " and "],
];
const inEnglish = (text: string) =>
  FOUNDER_WORDS.reduce((out, [pattern, word]) => out.replace(pattern, word), text);

// A founder's role, tidied ("CO-FOUNDER & CEO" -> "Co-founder and CEO"), or null when the text says anything more
// than a role here: "Founder, Other Company" and "Founding Engineer" are not this company's founder.
export function founderRole(text: string, company: string): string | null {
  let role = inEnglish(text.replace(/\s+/g, " ").trim());
  // A general partner founded a fund, and sits on this company's board.
  if (role.length < 7 || role.length > 90 || /general partner/i.test(role)) return null;
  const at = /^(.*?founder.*?)(?:\s*[,|·–—-]\s*|\s+(?:of|at|@|di|de|bei|von)\s+)([^,]+)$/i.exec(
    role,
  );
  if (at && sameName(at[2]!, company)) role = at[1]!;
  else if (/founder\s+(?:of|at|@|di|de|bei|von)\s/i.test(role)) return null;
  const words = fold(role.replace(/co[\s‐‑-]?founder/gi, "cofounder")).split(" ");
  if (!words.some((word) => word === "founder" || word === "cofounder")) return null;
  if (words.some((word) => !ROLE_WORDS.has(word))) return null;
  const tidy = role
    .replace(/[()]/g, " ")
    .replace(/co[\s‐‑-]?founder/gi, "Cofounder")
    .replace(/\s*(?:[,/|+•·–—]|&|\band\b|\s-\s)\s*/gi, ", ")
    .split(", ")
    .map((part) =>
      part
        .toLowerCase()
        .split(" ")
        .filter(Boolean)
        .join(" ")
        .replace(ACRONYM, (word) => word.toUpperCase())
        .replace("cofounder", "co-founder"),
    )
    .filter(Boolean);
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
