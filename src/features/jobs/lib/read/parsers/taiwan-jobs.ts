import { toTime } from "@/features/jobs/lib/posting/posting";
import { payFromFields } from "@/features/jobs/lib/facts/pay";
import { seniorityForYears } from "@/features/jobs/lib/match/level";
import type { EmploymentType } from "@/features/jobs/lib/types";
import { withoutPeople } from "./contacts";
import { TAIWAN_FIELDS } from "./official-kinds";
import { FeedShapeError, httpsLink, type RawJob } from "./shared";

// TaiwanJobs (Ministry of Labor, dataset 44062): the open jobs of one postal district as XML, at most 1,000 an
// answer; a fuller district is asked again by job category. No key. Open Government Data License 1.0, which asks for
// the source's name (docs/job-sources.md, 2026-12-20).

export const TAIWAN_PAGE = 1_000;

export function taiwanJobsUrl(district: string, category = ""): URL {
  const url = new URL("https://free.taiwanjobs.gov.tw/webservice_taipei/Webservice.ashx");
  url.search = new URLSearchParams({
    count: String(TAIWAN_PAGE),
    zipno: district,
    ...(category ? { jobno: category } : {}),
  }).toString();
  return url;
}

const span = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => String(from + i));
// Taiwan's three-digit postal districts (Chunghwa Post). One that holds no job answers with an empty list.
export const TAIWAN_DISTRICTS: readonly string[] = [
  ["100", "103", "104", "105", "106", "108", "110", "111", "112", "114", "115", "116"],
  [...span(200, 212), "220", "221", "222", "223", "224", "226", "227", "228"],
  [...span(231, 239), "241", "242", "243", "244", "247", "248", "249", "251", "252", "253"],
  [...span(260, 270), "272", "300", ...span(302, 308), ...span(310, 315)],
  ["320", ...span(324, 328), "330", ...span(333, 338), ...span(350, 354), "356", "357", "358"],
  [...span(360, 369), ...span(400, 408), ...span(411, 414), ...span(420, 424)],
  [...span(426, 429), ...span(432, 439), "500", ...span(502, 516), ...span(520, 530)],
  [...span(540, 546), "551", "552", "553", ...span(555, 558), "600", ...span(602, 616)],
  [...span(621, 625), ...span(630, 638), "640", "643", "646", "647", "648", "649"],
  [...span(651, 655), "700", "701", "702", "704", ...span(708, 745), ...span(800, 807)],
  [...span(811, 815), ...span(820, 833), "840", ...span(842, 852), ...span(880, 885)],
  [...span(890, 894), "896", ...span(900, 909), "911", "912", "913", ...span(920, 929)],
  ["931", "932", ...span(940, 947), ...span(950, 959), ...span(961, 966), ...span(970, 979)],
  ["981", "982", "983"],
].flat();
export const TAIWAN_CATEGORIES: readonly string[] = Array.from({ length: 22 }, (_, i) =>
  String(i + 1).padStart(2, "0"),
);

const CITIES: Record<string, string> = {
  台北市: "Taipei",
  臺北市: "Taipei",
  新北市: "New Taipei",
  桃園市: "Taoyuan",
  台中市: "Taichung",
  臺中市: "Taichung",
  台南市: "Tainan",
  臺南市: "Tainan",
  高雄市: "Kaohsiung",
  基隆市: "Keelung",
  新竹市: "Hsinchu",
  新竹縣: "Hsinchu County",
  苗栗縣: "Miaoli County",
  彰化縣: "Changhua County",
  南投縣: "Nantou County",
  雲林縣: "Yunlin County",
  嘉義市: "Chiayi",
  嘉義縣: "Chiayi County",
  屏東縣: "Pingtung County",
  宜蘭縣: "Yilan County",
  花蓮縣: "Hualien County",
  台東縣: "Taitung County",
  臺東縣: "Taitung County",
  澎湖縣: "Penghu County",
  金門縣: "Kinmen County",
  連江縣: "Lienchiang County",
};
const TYPES: Record<string, EmploymentType> = { 全職: "full_time", 兼職: "part_time" };
const PERIODS: Record<string, string> = { 月薪: "month", 時薪: "hour", 日薪: "day", 年薪: "year" };

// "無" asks for no experience, "3年以上" for three years or more.
const levelAsked = (experience: string) => {
  const years = experience === "無" ? 0 : Number.parseInt(experience, 10);
  return Number.isNaN(years) ? null : seniorityForYears(years);
};

// "20261231", Taiwan time. "額滿為止" (until filled) gives none.
const dayOf = (value: string, end = false) => {
  const parts = /^(\d{4})(\d{2})(\d{2})$/.exec(value);
  return parts
    ? toTime(`${parts[1]}-${parts[2]}-${parts[3]}T${end ? "23:59:59" : "00:00:00"}+08:00`)
    : null;
};

// Every tag is an ASCII name followed by its Chinese one in full-width brackets, so an XML parser refuses them.
function fieldsOf(row: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const match of row.matchAll(/<([A-Z][A-Z0-9_]*)[^>]*><!\[CDATA\[([\s\S]*?)\]\]>/g))
    out.set(match[1]!, match[2]!.trim());
  return out;
}

export function parseTaiwanJobs(xml: string): { jobs: RawJob[]; rows: number } {
  if (!xml.includes("<DataList")) throw new FeedShapeError("taiwanjobs");
  const rows = xml.split("<Data>").slice(1);
  const jobs = rows.flatMap((row): RawJob[] => {
    const field = fieldsOf(row);
    const url = httpsLink(field.get("URL_QUERY"));
    const externalId = url ? new URL(url).searchParams.get("HIRE_ID") : null;
    const title = field.get("OCCU_DESC");
    const company = field.get("COMPNAME");
    if (!url || !externalId || !title || !company) return [];
    const place = field.get("CITYNAME") ?? "";
    const city = CITIES[place.slice(0, 3)];
    const kind = TAIWAN_FIELDS[field.get("CJOB1_COUNT") ?? ""];
    const period = PERIODS[field.get("SALARYCD") ?? ""];
    const [min, max] = [Number(field.get("NT_L")), Number(field.get("NT_U"))];
    const facts = [
      ["工作地點", place],
      ["工作時間", field.get("WKTIME")],
      ["工作經驗", field.get("EXPERIENCE")],
      ["學歷要求", field.get("EDGRDESC")],
    ].flatMap(([name, value]) => (value ? [`${name}：${value}`] : []));
    return [
      {
        externalId,
        company,
        title,
        location: city ? `${city}, Taiwan` : "Taiwan",
        remote: false,
        employmentType: TYPES[field.get("WK_TYPE") ?? ""] ?? null,
        seniority: levelAsked(field.get("EXPERIENCE") ?? ""),
        ...(kind ? { work: { kind } } : {}),
        postedAt: dayOf(field.get("TRANDATE") ?? ""),
        validThrough: dayOf(field.get("STOP_DATE") ?? "", true),
        url,
        text: [withoutPeople(field.get("JOB_DETAIL") ?? ""), facts.join("\n")]
          .filter(Boolean)
          .join("\n\n"),
        // Null, not absent: without both ends the text's figure is no range.
        pay:
          period && min > 0 && max >= min
            ? payFromFields({ min, max, currency: "TWD", period })
            : null,
      },
    ];
  });
  return { jobs, rows: rows.length };
}
