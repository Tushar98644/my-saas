// @vitest-environment node
import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { JobReadError } from "@/features/jobs/lib/posting/errors";
import { calmCase, withoutPeople } from "./parsers/contacts";
import { nhsPay, parseNhsJobs } from "./parsers/nhs-jobs";
import { parseSeasonalJobs } from "./parsers/seasonal-jobs";
import { parseTaiwanJobs, TAIWAN_CATEGORIES, TAIWAN_DISTRICTS } from "./parsers/taiwan-jobs";
import { parseTeachingVacancies } from "./parsers/teaching-vacancies";
import {
  readNhsJobs,
  readSeasonalJobs,
  readTaiwanJobs,
  readTeachingVacancies,
  type RegisterFetch,
} from "./registers";

const NOW = Date.parse("2026-12-20T06:00:00Z");
const LATER = Date.now() + 60_000;
const no = () => Promise.reject(new Error("not asked"));
const get = (more: Partial<RegisterFetch>): RegisterFetch => ({
  json: no,
  text: no,
  bytes: no,
  ...more,
});

describe("people in an ad", () => {
  it("cuts phone numbers and e-mails, and keeps pay, dates and hours", () => {
    expect(
      withoutPeople(
        "Call Sam on 020 3960 0649, +44 20 3960 0649, (203) 803-0071 or +12038030071, or mail sam@school.sch.uk.",
      ),
    ).not.toMatch(/\d{3}|@/);
    expect(
      withoutPeople("電話 02-2345-6789 或 0912-345-678\n聯絡人：王小姐 分機 12\n薪資 30000"),
    ).toBe("電話 或 \n\n薪資 30000".replace(" 或 ", " 或 "));
    const kept =
      "£31,290.00 - £32,655.00, $16.50 to $18.25, 01-02-2027, 2027-02-15, 08:30-17:30, 40 hours";
    expect(withoutPeople(kept)).toBe(kept);
  });
  it("calms capitals only when the whole text shouts", () => {
    expect(calmCase("LANDSCAPE LABORER II")).toBe("Landscape Laborer II");
    expect(calmCase("SONS OF THE WEST, LLC.")).toBe("Sons of the West, LLC.");
    expect(calmCase("IBM Farms")).toBe("IBM Farms");
    expect(calmCase("CIT")).toBe("CIT");
    expect(calmCase("O&A FARMS")).toBe("O&A Farms");
  });
});

const VACANCY = {
  title: "Learning Support Assistant",
  datePosted: "2026-12-19",
  validThrough: "2027-01-31T23:59:00+00:00",
  description: "<p>Help pupils.</p><p>Ring Mr Reed - 020 3960 0649</p>",
  employmentType: ["FULL_TIME"],
  jobLocation: { address: { addressLocality: "Ilford", addressRegion: "London" } },
  baseSalary: {
    currency: "GBP",
    value: { value: "£31,290.00 - £32,655.00 Annually (FTE)\n\rLBR5", unitText: "YEAR" },
  },
  url: "https://teaching-vacancies.service.gov.uk/jobs/learning-support-assistant-cbc",
  hiringOrganization: { name: "CBC School" },
};

describe("Teaching Vacancies", () => {
  it("reads a page's jobs with place, pay and text, and no phone number", () => {
    const { jobs, pages } = parseTeachingVacancies({
      data: [VACANCY, { title: "" }],
      meta: { totalPages: 3 },
    });
    expect(pages).toBe(3);
    expect(jobs).toHaveLength(1);
    expect(jobs[0]).toMatchObject({
      externalId: "learning-support-assistant-cbc",
      company: "CBC School",
      location: "Ilford · London · United Kingdom",
      employmentType: "full_time",
      postedAt: Date.parse("2026-12-19T00:00:00Z"),
      pay: { min: 31_290, max: 32_655, currency: "GBP", period: "year" },
    });
    expect(jobs[0]!.text).toContain("Help pupils.");
    expect(jobs[0]!.text).not.toContain("3960");
  });
  it("reads every page, asks a failed one again, and gives up when it stays down", async () => {
    let failures = 1;
    const asked: string[] = [];
    const json = async (url: URL) => {
      const page = url.searchParams.get("page")!;
      asked.push(page);
      if (page === "2" && failures-- > 0) throw new JobReadError("unreachable");
      return { data: [{ ...VACANCY, url: `${VACANCY.url}-${page}` }], meta: { totalPages: 2 } };
    };
    expect(await readTeachingVacancies(get({ json }), LATER, 0)).toHaveLength(2);
    expect(asked).toEqual(["1", "2", "2"]);
    const down = async () => Promise.reject(new JobReadError("unreachable"));
    await expect(readTeachingVacancies(get({ json: down }), LATER, 0)).rejects.toThrow();
  });
});

const FARM = {
  caseNumber: "H-300-26336-399569",
  empBusinessName: "MIKKELSEN FARM",
  emppocFirstname: "JAMIE",
  emppocEmail: "boss@farm.example",
  dateAcceptanceLtrIssued: "2026-12-18T03:23:28.000Z",
  clearanceOrder: {
    jobTitle: "Agriculture Equipment Operator",
    jobDuties: "Raise wheat and barley. Call 701-370-2287.",
    jobAddReqinfo: "N/A",
    jobBeginDate: "15-Feb-2027",
    jobEndDate: "10-Dec-2027",
    jobHoursTotal: 40,
    jobWrksNeeded: 2,
    jobMinexpmonths: 3,
    jobWageOffer: 19.99,
    jobWagePer: "Hour",
    jobCity: "Langdon",
    jobState: "ND",
  },
};
const LANDSCAPE = {
  caseNumber: "H-400-26335-393748",
  empBusinessName: "ENVIRONMENTAL DESIGNS, LLC.",
  empTradeName: "WINTERBERRY GARDENS",
  dateAcceptanceLtrIssued: "2026-12-17T21:34:38.000Z",
  tempneedJobtitle: "LANDSCAPING LABORERS",
  jobDuties: "Mow and trim.",
  wageFrom: 23.13,
  wageTo: null,
  wagePer: "Hour",
  jobCity: "SOUTHINGTON",
  jobState: "CT",
  recIsLodging: 1,
};

describe("SeasonalJobs", () => {
  it("reads both kinds, and no person's name, phone or e-mail", () => {
    const [farm] = parseSeasonalJobs("h2a", [FARM]);
    expect(farm).toMatchObject({
      company: "Mikkelsen Farm",
      location: "Langdon, ND · United States",
      employmentType: "temporary",
      url: "https://seasonaljobs.dol.gov/jobs/H-300-26336-399569",
      pay: { min: 19.99, max: 19.99, currency: "USD", period: "hour" },
    });
    expect(farm!.text).toContain("Start: 15 Feb 2027");
    expect(farm!.text).toContain("H-2A visa workers");
    expect(JSON.stringify(farm)).not.toMatch(/jamie|boss@|370/i);
    const [other] = parseSeasonalJobs("h2b", [LANDSCAPE]);
    expect(other).toMatchObject({ company: "Winterberry Gardens", title: "Landscaping Laborers" });
    expect(other!.text).toContain("Housing is offered");
  });
  it("takes the newest day's file there is, and fails when a kind has none", async () => {
    const zip = async (kind: string) => {
      const file = new JSZip();
      file.file("day.json", JSON.stringify(kind === "h2a" ? [FARM] : [LANDSCAPE]));
      return file.generateAsync({ type: "nodebuffer" });
    };
    const asked: string[] = [];
    const bytes = async (url: URL) => {
      const [kind, day] = url.pathname.split("/").slice(-2);
      asked.push(`${kind} ${day}`);
      if (day !== "2026-12-18") throw new JobReadError("not_found");
      return zip(kind!);
    };
    expect(await readSeasonalJobs(get({ bytes }), NOW, LATER, 0)).toHaveLength(2);
    expect(asked.slice(0, 3)).toEqual(["h2a 2026-12-20", "h2a 2026-12-19", "h2a 2026-12-18"]);
    const none = async () => Promise.reject(new JobReadError("not_found"));
    await expect(readSeasonalJobs(get({ bytes: none }), NOW, LATER, 0)).rejects.toMatchObject({
      reason: "not_found",
    });
  });
});

const taiwanRow = (id: number, more: Record<string, string> = {}) => {
  const fields = {
    OCCU_DESC: "行政助理",
    WK_TYPE: "全職",
    STOP_DATE: "20270104",
    JOB_DETAIL: "整理文件，電話 02-2345-6789",
    CITYNAME: "台北市中正區",
    SALARYCD: "月薪",
    NT_L: "30000",
    NT_U: "35000",
    URL_QUERY: `https://job.taiwanjobs.gov.tw/Internet/jobwanted/JobDetail.aspx?EMPLOYER_ID=1&HIRE_ID=${id}`,
    COMPNAME: "兆豐",
    TRANDATE: "20261201",
    ...more,
  };
  const tags = Object.entries(fields).map(
    ([name, value]) => `<${name}（x）><![CDATA[${value}]]></${name}（x）>`,
  );
  return `<Data>\n${tags.join("\n")}\n</Data>`;
};
const taiwan = (rows: string[]) =>
  `<?xml version='1.0' ?><DataList>\n${rows.join("\n")}</DataList>`;

describe("TaiwanJobs", () => {
  it("reads a job with an English place, monthly pay and dates in Taiwan's time", () => {
    const { jobs, rows } = parseTaiwanJobs(taiwan([taiwanRow(7), taiwanRow(8, { COMPNAME: "" })]));
    expect(rows).toBe(2);
    expect(jobs).toHaveLength(1);
    expect(jobs[0]).toMatchObject({
      externalId: "7",
      location: "Taipei, Taiwan",
      employmentType: "full_time",
      postedAt: Date.parse("2026-11-30T16:00:00Z"),
      validThrough: Date.parse("2027-01-04T15:59:59Z"),
      pay: { min: 30_000, max: 35_000, currency: "TWD", period: "month" },
    });
    expect(jobs[0]!.text).not.toContain("2345");
    expect(() => parseTaiwanJobs("<html>busy</html>")).toThrow();
  });
  it("splits a full district by category, and leaves out ended and long untouched ads", async () => {
    const asked: string[] = [];
    const text = async (url: URL) => {
      const [zip, kind] = [url.searchParams.get("zipno")!, url.searchParams.get("jobno")];
      asked.push(`${zip}/${kind ?? ""}`);
      if (zip === "100" && !kind)
        return taiwan(Array.from({ length: 1_000 }, (_, i) => taiwanRow(i)));
      if (zip === "100") return taiwan(kind === "02" ? [taiwanRow(5_000)] : []);
      return taiwan([
        taiwanRow(6_000, { TRANDATE: "20260101" }),
        taiwanRow(6_001, { STOP_DATE: "20261201" }),
        taiwanRow(6_002, { STOP_DATE: "額滿為止" }),
      ]);
    };
    const jobs = await readTaiwanJobs(get({ text }), NOW, LATER, 0, ["100", "103"]);
    expect(jobs).toHaveLength(1_002);
    expect(asked).toHaveLength(2 + TAIWAN_CATEGORIES.length);
  });
  it("lists each district once", () => {
    expect(new Set(TAIWAN_DISTRICTS).size).toBe(TAIWAN_DISTRICTS.length);
    expect(TAIWAN_DISTRICTS.length).toBeGreaterThan(350);
  });
});

// Two adverts as the feed gives them (trimmed from a real page, 2026-12-21), and one without an employer.
const nhsAdvert = (id: number, more = "") =>
  `<vacancyDetails><id>${id}</id><reference>A0887-26-${id}</reference><title>Practice Cleaner </title>` +
  `<description>Introduction to the Role We are seeking a reliable Cleaner &amp; porter. Call 0113 496 0000...</description>` +
  `<employer>East Park Medical Centre</employer><type>Bank</type><salary>£14.50 to £16.50</salary>` +
  `<closeDate>2027-01-04</closeDate><postDate>2026-12-20T20:13:55.292383339</postDate>` +
  `<url>https://beta.jobs.nhs.uk/candidate/jobadvert/A0887-26-${id}</url>` +
  `<locations><location>Leeds, LS9 9JD</location><location>Newcastle Upon Tyne, NE27 0QJ</location></locations>${more}</vacancyDetails>`;
const nhsPage = (adverts: string[], pages: number) =>
  `<?xml version='1.0' encoding='UTF-8'?><nhsJobs>${adverts.join("")}<totalPages>${pages}</totalPages><totalResults>${adverts.length}</totalResults></nhsJobs>`;

describe("NHS Jobs", () => {
  it("reads a page's adverts with towns, pay and contract, and no phone number", () => {
    const { jobs, pages } = parseNhsJobs(
      nhsPage([nhsAdvert(5743884), nhsAdvert(1).replace(/<employer>.*<\/employer>/, "")], 126),
    );
    expect(pages).toBe(126);
    expect(jobs).toHaveLength(1);
    expect(jobs[0]).toMatchObject({
      externalId: "5743884",
      company: "East Park Medical Centre",
      title: "Practice Cleaner",
      location: "Leeds · Newcastle Upon Tyne · United Kingdom",
      employmentType: "temporary",
      postedAt: Date.parse("2026-12-20T20:13:55.292Z"),
      validThrough: Date.parse("2027-01-04T23:59:59Z"),
      url: "https://beta.jobs.nhs.uk/candidate/jobadvert/A0887-26-5743884",
      pay: { min: 14.5, max: 16.5, currency: "GBP", period: "hour" },
    });
    expect(jobs[0]!.text).toContain("Cleaner & porter.");
    expect(jobs[0]!.text).toContain("Pay: £14.50 to £16.50");
    expect(jobs[0]!.text).not.toContain("496");
    expect(() => parseNhsJobs("<html>busy</html>")).toThrow();
  });
  it("reads a year's pay range or one figure, and no pay from words", () => {
    expect(nhsPay("£25,760.00 to £27,476.00")).toMatchObject({
      min: 25_760,
      max: 27_476,
      period: "year",
    });
    expect(nhsPay("£25564.50")).toMatchObject({ min: 25_564.5, max: 25_564.5, period: "year" });
    expect(nhsPay("Negotiable")).toBeNull();
    expect(nhsPay("£500 to £900")).toBeNull();
  });
  it("reads every page, asks a failed one again, and gives up when it stays down", async () => {
    let failures = 1;
    const asked: string[] = [];
    const text = async (url: URL) => {
      const page = url.searchParams.get("page")!;
      asked.push(page);
      expect(url.searchParams.get("limit")).toBe("100");
      if (page === "2" && failures-- > 0) throw new JobReadError("unreachable");
      return nhsPage([nhsAdvert(Number(page))], 2);
    };
    expect(await readNhsJobs(get({ text }), LATER, 0)).toHaveLength(2);
    expect(asked).toEqual(["1", "2", "2"]);
    const down = async () => Promise.reject(new JobReadError("unreachable"));
    await expect(readNhsJobs(get({ text: down }), LATER, 0)).rejects.toThrow();
  });
});
