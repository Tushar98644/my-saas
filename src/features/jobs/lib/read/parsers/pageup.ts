import { decodeEntities, htmlToText } from "@/features/jobs/lib/posting/html";
import { toTime } from "@/features/jobs/lib/posting/posting";
import { FeedShapeError, joinLocation, REMOTE_WORDS, typeFrom, type RawJob } from "./shared";

// An employer's careers site on PageUp, the hiring system of most Australian universities, hospitals and big employers:
// the RSS feed each site publishes of all its jobs, `careers.pageuppeople.com/{client}/cw/en/rss`, with the whole post,
// place, type and closing date. robots.txt allows it (docs/job-sources.md, 2026-12-21).

export const pageupFeedUrl = (client: string) =>
  `https://careers.pageuppeople.com/${client}/cw/en/rss`;

function field(block: string, tag: string): string {
  const raw = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`).exec(block)?.[1] ?? "";
  const cdata = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(raw);
  return (cdata ? cdata[1]! : decodeEntities(raw)).trim();
}

// "WA|Perth" is Western Australia on a board that also hires in New South Wales, and Washington elsewhere.
const ONLY_AUSTRALIA =
  /(?:^|,)\s*(?:NSW|VIC|QLD|TAS|ACT|New South Wales|Victoria|Queensland|Tasmania|South Australia|Western Australia|Northern Territory|Australian Capital Territory)\b/i;
const STATES = /^(?:NSW|VIC|QLD|TAS|ACT|SA|WA|NT)$/i;

// "NSW|Huntingwood,VIC|Bundoora" is two places, widest part first; "Fort Lauderdale-Davie, Florida" is one.
function placeOf(written: string, australian: boolean): string {
  if (!written.includes("|"))
    return australian && STATES.test(written) ? `${written}, Australia` : written;
  const places = written.split(",").map((place) => {
    const parts = place
      .split("|")
      .map((part) => part.trim())
      .filter(Boolean)
      .reverse();
    const last = parts.at(-1) ?? "";
    return [...parts, australian && !/australia$/i.test(last) ? "Australia" : ""]
      .filter(Boolean)
      .join(", ");
  });
  return joinLocation(places.slice(0, 5));
}

export function parsePageup(xml: string, company: string, client: string): RawJob[] {
  if (!/<rss[\s>]/.test(xml) || !/<channel[\s>]/.test(xml)) throw new FeedShapeError("pageup");
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
  const australian = items.some((item) => ONLY_AUSTRALIA.test(field(item, "job:location")));
  const seen = new Set<string>();
  return items.flatMap((item): RawJob[] => {
    const title = field(item, "title");
    // The site's own language is part of the address: "/cw/en/job/1", "/cw/en-us/job/1".
    const [, language = "en", id] =
      /\/cw\/([a-z-]{2,7})\/job\/(\d{1,12})(?:[/?#]|$)/i.exec(field(item, "link")) ?? [];
    if (!title || !id || seen.has(id)) return [];
    seen.add(id);
    const location = placeOf(field(item, "job:location"), australian);
    const type = field(item, "job:workType");
    return [
      {
        externalId: id,
        company,
        title,
        location,
        remote: REMOTE_WORDS.test(location),
        employmentType: /casual/i.test(type) ? "temporary" : typeFrom(type),
        postedAt: toTime(field(item, "pubDate")),
        validThrough: toTime(field(item, "job:closingDate")),
        url: `https://careers.pageuppeople.com/${client}/cw/${language}/job/${id}`,
        text: htmlToText(field(item, "job:description") || field(item, "description")),
      },
    ];
  });
}
