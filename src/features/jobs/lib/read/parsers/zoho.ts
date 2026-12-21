import { decodeEntities, htmlToText } from "@/features/jobs/lib/posting/html";
import { toTime } from "@/features/jobs/lib/posting/posting";
import { FeedShapeError, httpsLink, REMOTE_WORDS, type RawJob } from "./shared";

// A Zoho Recruit career site's RSS, `{company}.zohorecruit.{com,in,eu,com.au}/jobs/{portal}/rss`. robots.txt allows
// `/jobs/*`, and the feed describes itself as "Post jobs to job search engines, job boards and the web"
// (docs/job-sources.md). Each description opens with "Category: …<br><br>Location: …<br>", then the post.

export const zohoRssUrl = (host: string, portal = "Careers") =>
  `https://${host}/jobs/${portal}/rss`;

function field(block: string, tag: string): string | null {
  const match = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`).exec(block);
  if (!match) return null;
  const cdata = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(match[1]!);
  return (cdata ? cdata[1]! : decodeEntities(match[1]!)).trim();
}

export function zohoCompanyName(xml: string): string | null {
  const title = field(/<channel>[\s\S]*?<item>|<channel>[\s\S]*$/.exec(xml)?.[0] ?? "", "title");
  const name = title?.replace(/\s+-\s+Careers?\s*$/i, "").trim();
  return name || null;
}

export function parseZoho(xml: string, company: string): RawJob[] {
  if (!/<rss[\s>]/.test(xml)) throw new FeedShapeError("zoho");
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
  return items.flatMap((block): RawJob[] => {
    const title = field(block, "title");
    const link = field(block, "link");
    const id = field(block, "guid");
    const url = httpsLink(link ? link.replace(/\?source=RSS$/, "") : null);
    if (!title || !url || !id || !/^\d{6,30}$/.test(id) || !/\.zohorecruit\./.test(url)) return [];
    const description = field(block, "description") ?? "";
    const location = decodeEntities(/Location:\s*([^<]*)</.exec(description)?.[1] ?? "").trim();
    const body = description.replace(/^[\s\S]*?<span id="spandesc">/, "");
    return [
      {
        externalId: id,
        company,
        title: decodeEntities(title),
        location,
        remote: REMOTE_WORDS.test(location),
        employmentType: null,
        postedAt: toTime(field(block, "pubDate")),
        validThrough: null,
        url,
        text: htmlToText(body),
      },
    ];
  });
}
