import { decodeEntities } from "@/features/jobs/lib/posting/html";
import type { JobPage } from "../paged";
import { FeedShapeError, REMOTE_WORDS, typeFrom } from "./shared";

// Its robots.txt disallows nothing; the RSS feed holds only the newest 20.

export const talentsoftHost = (company: string) => `${company}.talent-soft.com`;

// 1036 is French, which most sites have; one that hasn't answers in its own language.
export const talentsoftListUrl = (company: string, page = 1) =>
  `https://${talentsoftHost(company)}/offre-de-emploi/liste-offres.aspx?page=${page}&LCID=1036`;

const CARD = /<(?:div|li)[^>]*class="[^"]*(?:ts-offer-card|ts-offer-list-item)[ "]/;
const LINK =
  /<a[^>]*href="(?:https:\/\/[a-z0-9.-]+)?(\/[a-z-]+\/[a-z]+-[^"?#]*_(\d{1,12})\.aspx)[^"]*"[^>]*>([\s\S]*?)<\/a>/;

const CONTRACT =
  /\bstage\b|stagiaire|int[ée]rim|\bCD[DI]\b|dur[ée]e (?:in)?d[ée]termin[ée]e|vacation|alternance|apprentissage|professionnalisation|\bVIE\b|fonctionnaire|contractuel|titulaire|temps (?:plein|partiel|complet)/i;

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

function placeOf(written: string): string {
  const department = /\((?:\d{2,3}|2[AB])\)/.test(written);
  const place = written.replace(/\s*\((?:\d{2,3}|2[AB])\)/, "");
  return place && (department || FRENCH_AREAS.has(plain(place))) ? `${place}, France` : place;
}

const clean = (html: string) =>
  decodeEntities(html.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();

// A French and a German form are sure; an English site's 12/11 could be either day.
function dayOf(written: string, french: boolean): number | null {
  const parts = /^(\d{2})([/.])(\d{2})\2(\d{4})$/.exec(written);
  if (!parts || (parts[2] === "/" && !french)) return null;
  return Date.UTC(Number(parts[4]), Number(parts[3]) - 1, Number(parts[1]));
}
const ANY_DAY = /^\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}$/;

export function parseTalentsoft(html: string, company: string, token: string): JobPage {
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
    const contract = facts.find((fact) => CONTRACT.test(fact));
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
        employmentType: typeFrom(contract),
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
