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
import { xmlField, xmlText } from "./xml";

// Entries carry only an updated time, which stands in for the posted date.

const named = (block: string, tag: string) => {
  const inner = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, "g");
  return [...block.matchAll(inner)].map((m) => xmlField(m[1]!, "name", true));
};

export function parseHomerun(xml: string, company: string): RawJob[] {
  if (!/<feed[\s>]/.test(xml)) throw new FeedShapeError("homerun");
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
  return entries.flatMap((block): RawJob[] => {
    const description = /<description[^>]*>([\s\S]*?)<\/description>/.exec(block)?.[1] ?? "";
    const fields = block.replace(description, "");
    const title = xmlField(fields, "title", true);
    const id = xmlField(fields, "id", true);
    const link = /<link[^>]*rel="alternate"[^>]*href="([^"]+)"/.exec(fields)?.[1] ?? null;
    const url = httpsLink(link ? decodeEntities(link) : null);
    if (!title || !url || !id || !/^[\w-]{1,64}$/.test(id)) return [];
    const location = joinLocation(named(fields, "location").slice(0, 3));
    // "2026-12-10 13:46:28" is UTC, as the feed's own updated time says.
    const updated = xmlField(fields.replace(/<author>[\s\S]*?<\/author>/, ""), "updated", true);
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
