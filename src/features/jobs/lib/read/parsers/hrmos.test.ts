import { describe, expect, it } from "vitest";
import { JobReadError } from "@/features/jobs/lib/posting/errors";
import { jobPlaceTokens } from "@/features/jobs/lib/facts/job-places";
import { readHrmos } from "../hrmos";
import { hrmosCompanyName, hrmosListUrl, japanPlace, parseHrmos } from "./hrmos";

// Shaped like a company's HRMOS careers page (trimmed; made-up company and jobs).
const card = (id: string, title: string, tags: string[], address: string, body = "仕事内容") => `
  <li class="pg-list-cassette jsc-joblist-cassette">
    <a href="https://hrmos.co/pages/example/jobs/${id}">
      <div class="pg-list-cassette-detail"><div class="pg-list-cassette-detail-inner">
        <h2>${title}</h2>
        <p><span class="pg-list-cassette-body jsc-joblist-cassette-body">${body}</span></p>
      </div>
      <ul class="sg-tags cf">${tags.map((tag) => `<li>${tag}</li>`).join("")}<li class="sg-tag-location">${address}</li></ul>
      </div>
    </a>
  </li>`;

const page = (cards: string[], total: number) => `<html><head>
  <meta property="og:title" content="株式会社サンプル &amp; Co ">
  </head><body><section id="jsi-joblist" class="pg-list">
  <h2 class="pg-count"> 全 ${total.toLocaleString("en-US")} 件中 ${cards.length} 件 を表示しています </h2>
  <ul>${cards.join("")}</ul></section></body></html>`;

describe("HRMOS careers pages", () => {
  it("reads title, start of the post, type and place", () => {
    const { jobs, listed, total } = parseHrmos(
      page(
        [
          card(
            "1990037319695679488",
            "品質管理&amp;保証エンジニア",
            ["エネルギー", "正社員"],
            "【本社】神奈川県川崎市幸区堀川町72番地34",
            "募集背景<br>  新しい製品",
          ),
          card("0000005", "店舗スタッフ", ["アルバイト・パート"], ""),
        ],
        1034,
      ),
      "Example",
    );
    expect({ listed, total }).toEqual({ listed: 2, total: 1034 });
    expect(jobs).toEqual([
      {
        externalId: "1990037319695679488",
        company: "Example",
        title: "品質管理&保証エンジニア",
        location: "Kawasaki, Kanagawa, Japan",
        remote: false,
        employmentType: "full_time",
        postedAt: null,
        validThrough: null,
        url: "https://hrmos.co/pages/example/jobs/1990037319695679488",
        text: "募集背景 新しい製品",
        excerpt: true,
      },
      expect.objectContaining({
        title: "店舗スタッフ",
        location: "Japan",
        employmentType: "part_time",
      }),
    ]);
  });

  it("leaves out entries that are no opening", () => {
    const titles = ["求人に関するよくある質問", "【薬剤師職】キャリア登録", "まずはカジュアル面談"];
    const { jobs, listed } = parseHrmos(
      page(
        [
          ...titles.map((title, i) => card(`${i}`, title, [], "東京都港区")),
          card("9", "営業（カジュアル面談可）", [], "東京都港区"),
        ],
        4,
      ),
      "Example",
    );
    expect(listed).toBe(4);
    expect(jobs.map((job) => job.title)).toEqual(["営業（カジュアル面談可）"]);
  });

  it("names the company from the page", () => {
    expect(hrmosCompanyName(page([], 0))).toBe("株式会社サンプル & Co");
  });

  it("reads an empty page, and refuses one that is no job list", () => {
    expect(parseHrmos(page([], 0), "Example")).toEqual({ jobs: [], listed: 0, total: 0 });
    expect(() => parseHrmos("<html>404</html>", "Example")).toThrow();
  });

  it("writes Japanese addresses as places the board knows", () => {
    expect(japanPlace("東京都港区三田1丁目4-3")).toBe("Tokyo, Japan");
    expect(japanPlace("北海道札幌市西区琴似4条2丁目")).toBe("Sapporo, Hokkaido, Japan");
    expect(japanPlace("京都府京都市中京区")).toBe("Kyoto, Japan");
    // Another prefecture's city of the same name is not the big one.
    expect(japanPlace("兵庫県姫路市下手野1-12-1")).toBe("Hyogo, Japan");
    expect(japanPlace("東京都 / 大阪府")).toBe("Tokyo, Japan · Osaka, Japan");
    expect(japanPlace("渋谷区道玄坂1-2-3")).toBe("Tokyo, Japan");
    expect(japanPlace("名古屋市中村区名駅")).toBe("Nagoya, Aichi, Japan");
    expect(japanPlace("大阪本社")).toBe("Osaka, Japan");
    expect(japanPlace("他(1)")).toBe("Japan");
    expect(japanPlace("ベトナム ハノイ")).toBe("ベトナム ハノイ");
    for (const address of ["東京都港区", "神奈川県川崎市", "沖縄県那覇市", ""])
      expect(jobPlaceTokens(japanPlace(address))).toEqual(["JP"]);
  });
});

describe("readHrmos", () => {
  const cards = Array.from({ length: 250 }, (_, i) =>
    card(`J${i}`, `営業 ${i}`, ["正社員"], "東京都"),
  );

  it("reads every page and closes what the site no longer lists", async () => {
    const asked: string[] = [];
    const text = async (url: URL) => {
      asked.push(url.toString());
      const from = (Number(url.searchParams.get("page") ?? 1) - 1) * 100;
      return page(cards.slice(from, from + 100), cards.length);
    };
    const read = await readHrmos("example", "Example", { text }, Date.now() + 60_000);
    expect(read.raws).toHaveLength(250);
    expect(read.incremental).toBe(false);
    expect(asked).toEqual([1, 2, 3].map((n) => hrmosListUrl("example", n)));
  });

  it("keeps what it listed when a later page is refused, and closes nothing", async () => {
    const text = async (url: URL) => {
      if (url.searchParams.has("page")) throw new JobReadError("blocked", { detail: "http_429" });
      return page(cards.slice(0, 100), cards.length);
    };
    const read = await readHrmos("example", "Example", { text }, Date.now() + 60_000);
    expect(read.raws).toHaveLength(100);
    expect(read.incremental).toBe(true);
  });
});
