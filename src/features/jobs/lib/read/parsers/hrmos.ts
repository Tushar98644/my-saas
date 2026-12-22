import { decodeEntities } from "@/features/jobs/lib/posting/html";
import type { EmploymentType } from "@/features/jobs/lib/types";
import { namesSay } from "@/features/jobs/lib/facts/workplace";
import { FeedShapeError, httpsLink, placed, type RawJob } from "./shared";

// A company's careers page on HRMOS, a Japanese applicant-tracking system: `hrmos.co/pages/{company}/jobs`, 100 jobs a
// page with title, the start of the post, employment type and address. hrmos.co has no robots.txt (404) and no job
// feed; its terms bind the companies that buy it, not visitors (docs/job-sources.md, 2026-12-21). The post itself, with
// a JobPosting block, its date and its pay, is one more request, so the list carries no date.

export const hrmosListUrl = (company: string, page = 1) =>
  `https://hrmos.co/pages/${company}/jobs${page > 1 ? `?page=${page}` : ""}`;

const PREFECTURES: Record<string, string> = {
  北海道: "Hokkaido",
  青森県: "Aomori",
  岩手県: "Iwate",
  宮城県: "Miyagi",
  秋田県: "Akita",
  山形県: "Yamagata",
  福島県: "Fukushima",
  茨城県: "Ibaraki",
  栃木県: "Tochigi",
  群馬県: "Gunma",
  埼玉県: "Saitama",
  千葉県: "Chiba",
  東京都: "Tokyo",
  神奈川県: "Kanagawa",
  新潟県: "Niigata",
  富山県: "Toyama",
  石川県: "Ishikawa",
  福井県: "Fukui",
  山梨県: "Yamanashi",
  長野県: "Nagano",
  岐阜県: "Gifu",
  静岡県: "Shizuoka",
  愛知県: "Aichi",
  三重県: "Mie",
  滋賀県: "Shiga",
  京都府: "Kyoto",
  大阪府: "Osaka",
  兵庫県: "Hyogo",
  奈良県: "Nara",
  和歌山県: "Wakayama",
  鳥取県: "Tottori",
  島根県: "Shimane",
  岡山県: "Okayama",
  広島県: "Hiroshima",
  山口県: "Yamaguchi",
  徳島県: "Tokushima",
  香川県: "Kagawa",
  愛媛県: "Ehime",
  高知県: "Kochi",
  福岡県: "Fukuoka",
  佐賀県: "Saga",
  長崎県: "Nagasaki",
  熊本県: "Kumamoto",
  大分県: "Oita",
  宮崎県: "Miyazaki",
  鹿児島県: "Kagoshima",
  沖縄県: "Okinawa",
};
// The big cities, with their prefecture where its name isn't the city's.
const CITIES: Record<string, string> = {
  札幌市: "Sapporo, Hokkaido",
  仙台市: "Sendai, Miyagi",
  さいたま市: "Saitama",
  千葉市: "Chiba",
  横浜市: "Yokohama, Kanagawa",
  川崎市: "Kawasaki, Kanagawa",
  相模原市: "Sagamihara, Kanagawa",
  新潟市: "Niigata",
  静岡市: "Shizuoka",
  浜松市: "Hamamatsu, Shizuoka",
  名古屋市: "Nagoya, Aichi",
  京都市: "Kyoto",
  大阪市: "Osaka",
  堺市: "Sakai, Osaka",
  神戸市: "Kobe, Hyogo",
  岡山市: "Okayama",
  広島市: "Hiroshima",
  北九州市: "Kitakyushu, Fukuoka",
  福岡市: "Fukuoka",
  熊本市: "Kumamoto",
};
// "東京都" or, in an address written short, a Tokyo ward or a bare name ("渋谷区", "東京", "大阪").
const PREFECTURE = new RegExp(Object.keys(PREFECTURES).join("|"), "g");
const CITY = new RegExp(Object.keys(CITIES).join("|"));
const WARD =
  /千代田区|新宿区|文京区|台東区|墨田区|江東区|品川区|目黒区|大田区|世田谷区|渋谷区|中野区|杉並区|豊島区|荒川区|板橋区|練馬区|足立区|葛飾区|江戸川区/;
const SHORT_NAMES = Object.fromEntries(
  Object.entries(PREFECTURES).map(([name, english]) => [name.replace(/[都府県]$/, ""), english]),
);
const SHORT = new RegExp(Object.keys(SHORT_NAMES).join("|"));

// An address as the board shows places: "神奈川県川崎市幸区堀川町72" is "Kawasaki, Kanagawa, Japan". An address outside
// Japan, or one we can't read, stays as it is written; none at all is Japan.
export function japanPlace(written: string): string {
  // "他(2)": and two more places.
  const address = written.replace(/\s*他\s*[(（]\d+[)）]\s*$/, "");
  if (!address) return "Japan";
  const names = [...new Set(address.match(PREFECTURE) ?? [])];
  if (names.length > 1) return names.map((name) => `${PREFECTURES[name]}, Japan`).join(" · ");
  const city = CITY.exec(address)?.[0];
  const cityName = city ? CITIES[city] : undefined;
  if (names[0] && (!cityName || !cityName.endsWith(PREFECTURES[names[0]]!)))
    return `${PREFECTURES[names[0]]}, Japan`;
  if (cityName) return `${cityName}, Japan`;
  if (WARD.test(address)) return "Tokyo, Japan";
  const short = SHORT.exec(address)?.[0];
  if (short) return `${SHORT_NAMES[short]}, Japan`;
  return address;
}

const TYPES: readonly [RegExp, EmploymentType][] = [
  [/インターン/, "internship"],
  [/アルバイト|パート/, "part_time"],
  [/業務委託|フリーランス/, "contract"],
  [/派遣社員|臨時/, "temporary"],
  [/契約社員|嘱託/, "contract"],
  [/正社員|正職員/, "full_time"],
];
const typeOf = (tag: string) => TYPES.find(([word]) => word.test(tag))?.[1] ?? null;

// Entries that are no opening: the page's own notices, talent pools, "casual chats" and company briefings.
const NOT_A_JOB =
  /よくある質問|FAQ|キャリア登録|タレントプール|カジュアル面談(?!可|OK|歓迎|あり|有)|(?:会社|採用|オンライン)説明会|応募フォーム/i;

const textOf = (html: string) =>
  decodeEntities(html.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();

export function hrmosCompanyName(html: string): string | null {
  const title = /<meta property="og:title" content="([^"]*)"/.exec(html)?.[1];
  return title ? textOf(title) || null : null;
}

export type HrmosPage = { jobs: RawJob[]; listed: number; total: number };

export function parseHrmos(html: string, company: string): HrmosPage {
  // "全 1034 件中 100 件 を表示しています"
  const count = /全\s*([\d,]+)\s*件中/.exec(html)?.[1];
  const blocks = html.split('<li class="pg-list-cassette').slice(1);
  if (count === undefined && blocks.length === 0 && !html.includes("jsi-joblist"))
    throw new FeedShapeError("hrmos");
  const jobs = blocks.flatMap((block): RawJob[] => {
    const link = /<a href="(https:\/\/hrmos\.co\/pages\/[^"/]+\/jobs\/([^"/?#]{1,80}))"/.exec(
      block,
    );
    const url = httpsLink(link?.[1]);
    const title = textOf(/<h2>([\s\S]*?)<\/h2>/.exec(block)?.[1] ?? "");
    if (!link || !url || !title || NOT_A_JOB.test(title)) return [];
    const tags = [...block.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((tag) => textOf(tag[1]!));
    const address = textOf(/sg-tag-location">([\s\S]*?)<\/li>/.exec(block)?.[1] ?? "");
    const type = tags.map(typeOf).find((found) => found !== null) ?? null;
    return [
      {
        externalId: link[2]!,
        company,
        title,
        ...placed(namesSay({ title: tags.join(" "), location: address }), [japanPlace(address)]),
        employmentType: type,
        postedAt: null,
        validThrough: null,
        url,
        text: textOf(/jsc-joblist-cassette-body">([\s\S]*?)<\/span>/.exec(block)?.[1] ?? ""),
        excerpt: true,
      },
    ];
  });
  return {
    jobs,
    listed: blocks.length,
    total: count === undefined ? blocks.length : Number(count.replace(/,/g, "")),
  };
}
