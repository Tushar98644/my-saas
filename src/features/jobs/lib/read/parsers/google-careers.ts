import { countryName, isCountryCode } from "@/features/eligibility/lib/places";
import { decodeEntities, htmlToText } from "@/features/jobs/lib/posting/html";
import { toTime } from "@/features/jobs/lib/posting/posting";
import { FeedShapeError, httpsLink, joinLocation, typeFrom, type RawJob } from "./shared";

// robots.txt allows this file, and Google's terms ask automated readers to follow it.
export const GOOGLE_FEED_URL = new URL(
  "https://www.google.com/about/careers/applications/jobs/feed.xml",
);

const field = (block: string, tag: string) =>
  decodeEntities(new RegExp(`<${tag}>([^<]*)</${tag}>`).exec(block)?.[1] ?? "").trim();

// "Ontario, CA" is Canada, as the feed writes US places "Mountain View, CA, USA".
const place = (name: string) =>
  name.replace(/, ([A-Z]{2})$/, (all, code: string) =>
    isCountryCode(code) ? `, ${countryName(code)}` : all,
  );

const REMOTE_PLACES = /^(?:Remote location|À distance)[^:\n]*:\s*(.+?)\.?$/m;
// Some are marked remote only for being far from an office.
const ON_SITE =
  /\b100% on-?site\b|\bon-?site (?:role|presence)\b|\bdays? (?:a|per) week in\b|\bhours of flight time\b/i;

export function parseGoogleCareers(xml: string): RawJob[] {
  if (!xml.includes("<jobs>")) throw new FeedShapeError("google");
  return xml
    .split("<job>")
    .slice(1)
    .flatMap((block): RawJob[] => {
      const externalId = field(block, "jobid");
      const title = field(block, "title");
      const url = httpsLink(field(block, "url"));
      if (!externalId || !title || !url) return [];
      const text = htmlToText(field(block, "description"));
      // "isHybrid" is a choice between an office and home, not days at home, so it isn't read.
      const remote = field(block, "isRemote") === "Yes" && !ON_SITE.test(text);
      const places = block
        .split("<location>")
        .slice(1)
        .map((spot) => ["city", "state", "country"].map((tag) => field(spot, tag)))
        .map((parts) => parts.filter(Boolean).join(", "));
      if (remote) places.unshift(...(REMOTE_PLACES.exec(text)?.[1]?.split("; ") ?? []));
      return [
        {
          externalId,
          company: field(block, "employer") || "Google",
          title,
          location: joinLocation([
            remote ? "Remote" : null,
            ...[...new Set(places)].slice(0, 4).map(place),
          ]),
          remote,
          employmentType: typeFrom(field(block, "jobtype")),
          postedAt: toTime(field(block, "published")),
          validThrough: null,
          url,
          text,
        },
      ];
    });
}
