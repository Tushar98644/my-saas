import { decodeEntities } from "@/features/jobs/lib/posting/html";
import type { EmploymentType } from "@/features/jobs/lib/types";
import type { JobPage } from "../paged";
import { FeedShapeError, REMOTE_WORDS } from "./shared";

// An employer's career site on Talentsoft (Cegid), the hiring system of many large French employers and public bodies:
// `{company}.talent-soft.com/offre-de-emploi/liste-offres.aspx`, about 10 jobs a page with title, day, contract and
// place. Its robots.txt is empty, so nothing is disallowed; the site's RSS feed holds only the newest 20
// (docs/job-sources.md, 2026-12-21). The post is one more request, so the list carries no text.

export const talentsoftHost = (company: string) => `${company}.talent-soft.com`;

// 1036 is French, which most sites have; one that hasn't answers in its own language.
export const talentsoftListUrl = (company: string, page = 1) =>
  `https://${talentsoftHost(company)}/offre-de-emploi/liste-offres.aspx?page=${page}&LCID=1036`;

const CARD = /<(?:div|li)[^>]*class="[^"]*(?:ts-offer-card|ts-offer-list-item)[ "]/;
// "/offre-de-emploi/emploi-x_1.aspx", "/stelle/stelle-x_1.aspx": the site's own language names the folder.
const LINK =
  /<a[^>]*href="(?:https:\/\/[a-z0-9.-]+)?(\/[a-z-]+\/[a-z]+-[^"?#]*_(\d{1,12})\.aspx)[^"]*"[^>]*>([\s\S]*?)<\/a>/;

const CONTRACTS: readonly [RegExp, EmploymentType][] = [
  [/\bstage\b|stagiaire/i, "internship"],
  [/int[ée]rim/i, "temporary"],
  [/\bCDD\b|dur[ée]e d[ée]termin[ée]e|vacation/i, "contract"],
  [/\bCDI\b|ind[ée]termin[ée]e/i, "full_time"],
];
// Contracts that are none of the board's kinds: still no place.
const OTHER_CONTRACT =
  /alternance|apprentissage|professionnalisation|\bVIE\b|fonctionnaire|contractuel|titulaire|temps (?:plein|partiel|complet)/i;

// France's regions and departments, which many sites give as the place.
const FRENCH_AREAS = new Set(
  `auvergne rhone alpes|bourgogne franche comte|bretagne|centre val de loire|corse|grand est|hauts de france|ile de france|
  normandie|nouvelle aquitaine|occitanie|pays de la loire|provence alpes cote d azur|paca|guadeloupe|martinique|guyane|
  la reunion|mayotte|ain|aisne|allier|alpes de haute provence|hautes alpes|alpes maritimes|ardeche|ardennes|ariege|aube|
  aude|aveyron|bouches du rhone|calvados|cantal|charente|charente maritime|cher|correze|cote d or|cotes d armor|creuse|
  dordogne|doubs|drome|eure|eure et loir|finistere|gard|haute garonne|gers|gironde|herault|ille et vilaine|indre|
  indre et loire|isere|jura|landes|loir et cher|loire|haute loire|loire atlantique|loiret|lot|lot et garonne|lozere|
  maine et loire|manche|marne|haute marne|mayenne|meurthe et moselle|meuse|morbihan|moselle|nievre|nord|oise|orne|
  pas de calais|puy de dome|pyrenees atlantiques|hautes pyrenees|pyrenees orientales|bas rhin|haut rhin|rhone|haute saone|
  saone et loire|sarthe|savoie|haute savoie|paris|seine maritime|seine et marne|yvelines|deux sevres|somme|tarn|
  tarn et garonne|var|vaucluse|vendee|vienne|haute vienne|vosges|yonne|territoire de belfort|essonne|hauts de seine|
  seine saint denis|val de marne|val d oise`
    .split("|")
    .map((name) => name.trim()),
);
const plain = (name: string) =>
  name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z]+/g, " ")
    .trim();

// "Eure et Loir (28)" and "13 - Bouches du Rhône" are in France whatever else the employer's list holds.
function placeOf(written: string): string {
  const department = /\((?:\d{2,3}|2[AB])\)/.test(written);
  const place = written.replace(/\s*\((?:\d{2,3}|2[AB])\)/, "");
  return place && (department || FRENCH_AREAS.has(plain(place))) ? `${place}, France` : place;
}

const clean = (html: string) =>
  decodeEntities(html.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();

// "18/12/2026" on a French site and "18.12.2026" on a German one; an English site's 12/11 could be either day.
function dayOf(written: string, french: boolean): number | null {
  const parts = /^(\d{2})([/.])(\d{2})\2(\d{4})$/.exec(written);
  if (!parts || (parts[2] === "/" && !french)) return null;
  return Date.UTC(Number(parts[4]), Number(parts[3]) - 1, Number(parts[1]));
}
const ANY_DAY = /^\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}$/;

export function parseTalentsoft(html: string, company: string, token: string): JobPage {
  // "GEODIS - Résultat de votre recherche (498 offres, page 1)", "Ihr Suchergebnis (112 Stellenangebote, Seite 1)"
  const title = clean(/<title>([^<]*)<\/title>/.exec(html)?.[1] ?? "");
  const total = /\(\s*(\d[\d\s]*?)\s+\D+\d+\s*\)/.exec(title)?.[1];
  if (!total) throw new FeedShapeError("talentsoft");
  const french = /\boffres?\b/i.test(title);
  const cards = html.split(CARD).slice(1);
  const jobs = cards.flatMap((card) => {
    const link = LINK.exec(card);
    const name = clean(link?.[3] ?? "");
    if (!link || !name) return [];
    const list = card.slice(0, card.indexOf("</ul>") + 1);
    const facts = [...list.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((fact) => clean(fact[1]!));
    const contract = facts.find(
      (fact) => CONTRACTS.some(([word]) => word.test(fact)) || OTHER_CONTRACT.test(fact),
    );
    const place = facts.findLast(
      (fact) => fact && fact !== contract && !/^r[ée]f/i.test(fact) && !ANY_DAY.test(fact),
    );
    const location = placeOf(place ?? "");
    return [
      {
        externalId: link[2]!,
        company,
        title: name,
        location,
        remote: REMOTE_WORDS.test(location),
        employmentType: CONTRACTS.find(([word]) => word.test(contract ?? ""))?.[1] ?? null,
        postedAt: facts.map((fact) => dayOf(fact, french)).find((day) => day !== null) ?? null,
        validThrough: null,
        url: `https://${talentsoftHost(token)}${link[1]!}`,
        text: "",
      },
    ];
  });
  if (cards.length && !jobs.length) throw new FeedShapeError("talentsoft");
  return { jobs, listed: cards.length, total: Number(total.replace(/\s/g, "")) };
}
