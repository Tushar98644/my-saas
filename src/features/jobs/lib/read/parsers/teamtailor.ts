import { decodeEntities, htmlToText } from "@/features/jobs/lib/posting/html";
import { toTime } from "@/features/jobs/lib/posting/posting";
import { FeedShapeError, httpsLink, joinLocation, REMOTE_WORDS, type RawJob } from "./shared";

// A careers site's documented RSS feed, `{company}.teamtailor.com/jobs.rss`
// (support.teamtailor.com/en/articles/11171756-rss-feed-how-to-guide): title, description, link, remote status,
// a global id and the job's locations. Links may point at the employer's own careers domain.

function xmlText(raw: string): string {
  const cdata = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(raw);
  return cdata ? cdata[1]! : decodeEntities(raw);
}

function xmlField(block: string, tag: string): string | null {
  const match = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`).exec(block);
  return match ? xmlText(match[1]!).trim() : null;
}

// "fully" and "temporary" are remote jobs; "hybrid" names its office.
const REMOTE_STATUS = new Set(["fully", "temporary"]);

export function parseTeamtailor(xml: string, company: string): RawJob[] {
  if (!/<rss[\s>]/.test(xml) || !/<channel>/.test(xml)) throw new FeedShapeError("teamtailor");
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
  return items.flatMap((block): RawJob[] => {
    const description = /<description>([\s\S]*?)<\/description>/.exec(block)?.[1] ?? "";
    const fields = block.replace(description, "");
    const title = xmlField(fields, "title");
    const url = httpsLink(xmlField(fields, "link"));
    if (!title || !url) return [];
    // The job's number in its link ("/jobs/8896098-…") is stable; the guid is the fallback.
    const id =
      /\/jobs\/(\d{1,20})(?:-|$|\/|\?)/.exec(new URL(url).pathname)?.[1] ??
      xmlField(fields, "guid");
    if (!id || !/^[\w-]{1,64}$/.test(id)) return [];
    const places = [...fields.matchAll(/<tt:location>([\s\S]*?)<\/tt:location>/g)]
      .slice(0, 3)
      .map((m) =>
        joinLocation([
          xmlField(m[1]!, "tt:city") ?? xmlField(m[1]!, "tt:name"),
          xmlField(m[1]!, "tt:country"),
        ])
          .split(" · ")
          .join(", "),
      );
    const status = xmlField(fields, "remoteStatus")?.toLowerCase() ?? "";
    const remote = REMOTE_STATUS.has(status);
    const location = joinLocation([...places, remote && places.length === 0 ? "Remote" : null]);
    return [
      {
        externalId: id,
        company,
        title,
        location,
        remote: remote || REMOTE_WORDS.test(location),
        employmentType: null,
        postedAt: toTime(xmlField(fields, "pubDate")),
        validThrough: null,
        url,
        text: htmlToText(xmlText(description.trim())),
      },
    ];
  });
}
