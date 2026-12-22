import { decodeEntities } from "@/features/jobs/lib/posting/html";
import { FeedShapeError, joinLocation, placed, type RawJob } from "./shared";

// An employer's softgarden career board, `{company}.softgarden.io/de/vacancies`: every open job on one page, no paging,
// with title, day, place and link. robots.txt allows the board and the job pages (not /api/, /rest/ or /apply/), which
// ask to be indexed; softgarden's terms bind the companies that buy it (docs/job-sources.md, 2026-12-21). The post, with
// its JobPosting block, is one more request, so the list carries no text.

export const softgardenListUrl = (company: string) =>
  `https://${company}.softgarden.io/de/vacancies`;

const LINK = /<a href="[^"]*?\/job\/(\d{4,20})(?:\/([^"?#]*))?[^"]*"[^>]*>([\s\S]*?)<\/a>/;
const PLACE = /class="location-view-item">([^<]*)</g;

const clean = (html: string) =>
  decodeEntities(html.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();

export function softgardenCompanyName(html: string): string | null {
  const title = clean(/<title>([^<]*)<\/title>/.exec(html)?.[1] ?? "");
  return /^[^|]*\|\s*(.+)$/.exec(title)?.[1]?.trim() || null;
}

// "21.12.26": the German board always writes day, month, year.
function dayOf(written: string | undefined): number | null {
  const parts = /^\s*(\d{1,2})\.(\d{1,2})\.(\d{2})\s*$/.exec(written ?? "");
  if (!parts) return null;
  const [day, month, year] = [Number(parts[1]), Number(parts[2]), 2000 + Number(parts[3])];
  const at = Date.UTC(year, month - 1, day);
  return new Date(at).getUTCMonth() === month - 1 ? at : null;
}

// Germany's word for home office, beside the shared English ones.
const HOME = /\b(?:home ?-?office|mobiles arbeiten)\b/i;

export function parseSoftgarden(html: string, company: string, host: string): RawJob[] {
  if (/class="no-jobs"/.test(html)) return [];
  if (!/class="[^"]*\bmatchContainer\b/.test(html)) throw new FeedShapeError("softgarden");
  const seen = new Set<string>();
  return html
    .split(/<div class="matchElement" id="job_id_/)
    .slice(1)
    .flatMap((block): RawJob[] => {
      const link = LINK.exec(block);
      if (!link) return [];
      const [, id = "", slug = "", name = ""] = link;
      const title = clean(name);
      if (!title || seen.has(id)) return [];
      seen.add(id);
      // "Heimsheim," and "Deutschland" are two items of one place.
      const places = [...block.matchAll(PLACE)].map((place) => clean(place[1]!)).filter(Boolean);
      const location = places.some((place) => place.endsWith(","))
        ? places.join(" ").replace(/,$/, "")
        : joinLocation(places.slice(0, 5));
      const home = places.filter((place) => HOME.test(place)).length;
      return [
        {
          externalId: id,
          company,
          title,
          // Home office beside a town is a choice of the two; alone it's the whole place.
          ...placed(home === 0 ? null : home < places.length ? "Hybrid" : "Remote", [location]),
          employmentType: null,
          postedAt: dayOf(/class="matchValue date">([^<]*)</.exec(block)?.[1]),
          validThrough: null,
          url: `https://${host}/job/${id}${slug ? `/${slug}` : ""}`,
          text: "",
        },
      ];
    });
}
