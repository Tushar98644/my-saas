import { decodeEntities } from "@/features/jobs/lib/posting/html";
import { toTime } from "@/features/jobs/lib/posting/posting";
import { FeedShapeError, httpsLink, joinLocation, REMOTE_WORDS, type RawJob } from "./shared";

// An employer's vacancies on EasyCruit (Visma), used in Norway, Sweden, Denmark and the Netherlands: the XML list each
// career site exports for other sites, `{company}.easycruit.com/export/xml/vacancy/list.xml`. robots.txt allows all but
// /intranet/ (docs/job-sources.md, 2026-12-21). It holds title, place, dates and type; the post is read live.

export const easycruitListUrl = (company: string) =>
  `https://${company}.easycruit.com/export/xml/vacancy/list.xml`;

const field = (block: string, tag: string) =>
  decodeEntities(new RegExp(`<${tag}>([^<]*)</${tag}>`).exec(block)?.[1] ?? "")
    .replace(/\s+/g, " ")
    .trim();
const attribute = (block: string, name: string) =>
  new RegExp(`\\s${name}="([^"]*)"`).exec(block)?.[1] ?? "";

const TYPES = {
  internship: "internship",
  "fixed-term-contract": "temporary",
  contract: "contract",
  temporary: "temporary",
  parttime: "part_time",
  fulltime: "full_time",
} as const;

export function parseEasycruit(xml: string, company: string, host: string): RawJob[] {
  if (!/<VacancyList[\s>]/.test(xml)) throw new FeedShapeError("easycruit");
  const vacancies = xml.match(/<Vacancy id=[\s\S]*?<\/Vacancy>/g) ?? [];
  return vacancies.flatMap((vacancy): RawJob[] => {
    const id = attribute(vacancy, "id");
    const title = field(vacancy, "Title");
    const url = httpsLink(field(vacancy, "VacancyURL"));
    // The vacancy's page on the employer's own EasyCruit site, never a link elsewhere.
    if (!/^\d{1,12}$/.test(id) || !title || !url || new URL(url).hostname !== host) return [];
    const countries = [...vacancy.matchAll(/<Country [^>]*name="([^"]*)"/g)].map((match) =>
      decodeEntities(match[1]!),
    );
    const town = field(vacancy, "Location");
    const [country, ...others] = [...new Set(countries)];
    // One country completes the town; several are places of their own.
    const location =
      country && others.length === 0
        ? [town, country].filter(Boolean).join(", ")
        : joinLocation([town, ...countries]);
    const types = [...vacancy.matchAll(/<Item type="(?:extent|duration)" id="([^"]*)"/g)].map(
      (match) => match[1]!,
    );
    const type = Object.keys(TYPES).find((key) => types.includes(key)) as
      keyof typeof TYPES | undefined;
    return [
      {
        externalId: id,
        company,
        title,
        location,
        remote: REMOTE_WORDS.test(location),
        employmentType: type ? TYPES[type] : null,
        postedAt: toTime(attribute(vacancy, "date_start")),
        validThrough: toTime(attribute(vacancy, "date_end")),
        url,
        text: "",
      },
    ];
  });
}
