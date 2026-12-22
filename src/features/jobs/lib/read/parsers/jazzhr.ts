import { decodeEntities } from "@/features/jobs/lib/posting/html";
import { FeedShapeError, httpsLink, REMOTE_WORDS, type RawJob } from "./shared";

// A JazzHR careers page, `{company}.applytojob.com/apply`: every open job on one page, no paging. JazzHR has no list
// feed; its robots.txt allows everything but `/cb` and lists sitemaps of every job (app.jazz.co/feeds/google/xml/N),
// and its terms bind customers, not visitors (docs/job-sources.md, 2026-12-18). The page gives title and place;
// the post itself (with a JobPosting block and its date) is one more request, so the list carries no date or text, and
// never rewrites a job that Stapply's file gave them (stapply.ts).

const LINK =
  /<h3 class='list-group-item-heading'>\s*<a href="(https:\/\/[a-z0-9-]{1,63}\.applytojob\.com\/apply\/([A-Za-z0-9]{6,80})\/[^"?#]*)[^"]*">([\s\S]*?)<\/a>/;
const FACT = (icon: string) => new RegExp(`<i class='fa fa-${icon}'></i>([^<]*)<`);

export const jazzhrListUrl = (company: string) => `https://${company}.applytojob.com/apply`;

export function jazzhrCompanyName(html: string): string | null {
  const title = /<title>([^<]*)<\/title>/.exec(html)?.[1];
  const name = title
    ? decodeEntities(title)
        .replace(/\s+-\s+Career Page\s*$/i, "")
        .trim()
    : "";
  return name || null;
}

export function parseJazzhr(html: string, company: string): RawJob[] {
  if (!/class='[^']*jobs-list/.test(html) && !/list-group-item-heading/.test(html))
    throw new FeedShapeError("jazzhr");
  const seen = new Set<string>();
  return html
    .split('<li class="list-group-item">')
    .slice(1)
    .flatMap((block): RawJob[] => {
      const link = LINK.exec(block);
      if (!link) return [];
      const url = httpsLink(link[1]);
      const id = link[2]!;
      const title = decodeEntities(link[3]!).replace(/\s+/g, " ").trim();
      if (!url || !title || seen.has(id)) return [];
      seen.add(id);
      const location = decodeEntities(FACT("map-marker").exec(block)?.[1] ?? "").trim();
      return [
        {
          externalId: id,
          company,
          title,
          location,
          remote: REMOTE_WORDS.test(location),
          employmentType: null,
          postedAt: null,
          validThrough: null,
          url,
          text: "",
          listingOnly: true,
        },
      ];
    });
}
