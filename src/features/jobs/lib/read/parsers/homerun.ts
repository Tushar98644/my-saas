import { decodeEntities, htmlToText } from "@/features/jobs/lib/posting/html";
import { toTime } from "@/features/jobs/lib/posting/posting";
import {
  FeedShapeError,
  httpsLink,
  joinLocation,
  REMOTE_WORDS,
  typeFrom,
  type RawJob,
} from "./shared";

// A careers site's Atom feed, `feed.homerun.co/{subdomain}`, which Homerun offers "for job boards or other tools"
// (help.homerun.co/en/articles/5013627-how-to-generate-an-xml-feed) and each careers page links as its alternate.
// Entries carry only an updated time, which stands in for the posted date.

function xmlText(raw: string): string {
  const cdata = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(raw);
  return cdata ? cdata[1]! : decodeEntities(raw);
}

function xmlField(block: string, tag: string): string | null {
  const match = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`).exec(block);
  return match ? xmlText(match[1]!).trim() : null;
}

const named = (block: string, tag: string) => {
  const inner = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, "g");
  return [...block.matchAll(inner)].map((m) => xmlField(m[1]!, "name"));
};

export function parseHomerun(xml: string, company: string): RawJob[] {
  if (!/<feed[\s>]/.test(xml)) throw new FeedShapeError("homerun");
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
  return entries.flatMap((block): RawJob[] => {
    const description = /<description[^>]*>([\s\S]*?)<\/description>/.exec(block)?.[1] ?? "";
    const fields = block.replace(description, "");
    const title = xmlField(fields, "title");
    const id = xmlField(fields, "id");
    const link = /<link[^>]*rel="alternate"[^>]*href="([^"]+)"/.exec(fields)?.[1] ?? null;
    const url = httpsLink(link ? decodeEntities(link) : null);
    if (!title || !url || !id || !/^[\w-]{1,64}$/.test(id)) return [];
    const location = joinLocation(named(fields, "location").slice(0, 3));
    // "2026-12-10 13:46:28" is UTC, as the feed's own updated time says.
    const updated = xmlField(fields.replace(/<author>[\s\S]*?<\/author>/, ""), "updated");
    return [
      {
        externalId: id,
        company,
        title,
        location,
        remote: REMOTE_WORDS.test(location),
        employmentType: typeFrom(named(fields, "type")[0]),
        postedAt: toTime(
          updated
            ? `${updated.replace(" ", "T")}${/(Z|[+-]\d\d:?\d\d)$/.test(updated) ? "" : "Z"}`
            : null,
        ),
        validThrough: null,
        url,
        text: htmlToText(xmlText(description.trim())),
      },
    ];
  });
}
