import { describe, expect, it } from "vitest";
import { workdayBoard } from "../careers";
import { FeedShapeError } from "./shared";
import {
  countryFacet,
  isTargetCountry,
  parseWorkdayJob,
  parseWorkdayList,
  workdayJobUrl,
  listingPlace,
  workdayListingJob,
  workdayListUrl,
  workdayPostedAt,
} from "./workday";
import {
  WORKDAY_JOB_ISRAEL,
  WORKDAY_JOB_UK,
  WORKDAY_LIST,
  WORKDAY_TARGET_NEXT,
  WORKDAY_TARGET_PAGE,
} from "@/features/jobs/lib/test-fixtures";

const READ_AT = Date.UTC(2026, 10, 22, 6);
const DAY = 24 * 60 * 60 * 1_000;
const NVIDIA = workdayBoard("nvidia.wd5/NVIDIAExternalCareerSite");

describe("workdayBoard", () => {
  it("reads the tenant, host and site from a seed token", () => {
    expect(NVIDIA).toEqual({
      tenant: "nvidia",
      host: "nvidia.wd5.myworkdayjobs.com",
      site: "NVIDIAExternalCareerSite",
    });
    expect(workdayListUrl(NVIDIA).toString()).toBe(
      "https://nvidia.wd5.myworkdayjobs.com/wday/cxs/nvidia/NVIDIAExternalCareerSite/jobs",
    );
    expect(workdayJobUrl(NVIDIA, "/job/UK-Remote/X_JR1").toString()).toBe(
      "https://nvidia.wd5.myworkdayjobs.com/wday/cxs/nvidia/NVIDIAExternalCareerSite/job/UK-Remote/X_JR1",
    );
  });

  it("refuses a token that could point anywhere else", () => {
    for (const token of [
      "nvidia/NVIDIAExternalCareerSite",
      "nvidia.wd5.evil.com/site",
      "nvidia.wd5/site/../x",
      "nvi dia.wd5/site",
      "nvidia.wdx/site",
    ])
      expect(() => workdayBoard(token)).toThrow(FeedShapeError);
  });
});

describe("parseWorkdayList", () => {
  it("keeps postings with a title and path, and finds the country facet among nested ones", () => {
    const page = parseWorkdayList(WORKDAY_LIST);
    expect(page.total).toBe(2000);
    expect(page.listings).toEqual([
      {
        title: "DevOps and Automation Engineer – ICPE",
        externalPath: "/job/Israel-Yokneam/DevOps-and-Automation-Engineer---ICPE_JR2025436-1",
        locationsText: "Israel, Yokneam",
        postedOn: "Posted Today",
      },
    ]);
    const countries = countryFacet(page.facets);
    expect(countries?.parameter).toBe("locationHierarchy1");
    expect(countries?.values.map((value) => value.code)).toEqual(["BR", "IN", "IL", "GB", "US"]);
    expect(
      countries?.values
        .filter((value) => value.code !== null && isTargetCountry(value.code))
        .map((v) => v.code),
    ).toEqual(["BR", "GB", "US"]);
  });

  it("falls back to a site list whose values name their country", () => {
    const countries = countryFacet([
      {
        parameter: "locations",
        values: [
          { id: "a", name: "US, Oregon, Hillsboro", count: 40 },
          { id: "b", name: "Costa Rica, San Jose", count: 9 },
          { id: "c", name: "Bangalore, India", count: 12 },
          { id: "d", name: "Remote", count: 3 },
        ],
      },
    ]);
    expect(countries).toEqual({
      parameter: "locations",
      values: [
        { id: "a", code: "US", count: 40 },
        { id: "b", code: "CR", count: 9 },
        { id: "c", code: "IN", count: 12 },
        { id: "d", code: null, count: 3 },
      ],
    });
  });

  it("reads remote-US and state values as the US, and keeps values naming no country", () => {
    const countries = countryFacet([
      {
        parameter: "locationCountry",
        values: [
          { id: "a", name: "United States of America", count: 120 },
          { id: "b", name: "Remote - United States", count: 30 },
          { id: "c", name: "Canada", count: 8 },
          { id: "d", name: "Mexico", count: 5 },
          { id: "e", name: "Remote", count: 2 },
        ],
      },
    ]);
    expect(countries?.values.map((value) => value.code)).toEqual(["US", "US", "CA", "MX", null]);
    const states = countryFacet([
      {
        parameter: "locationState",
        values: [
          { id: "a", name: "California", count: 40 },
          { id: "b", name: "Texas", count: 20 },
          { id: "c", name: "New York", count: 10 },
        ],
      },
    ]);
    expect(states?.values.map((value) => value.code)).toEqual(["US", "US", "US"]);
  });

  it("finds no country facet when a site has none", () => {
    expect(countryFacet(parseWorkdayList(WORKDAY_TARGET_PAGE).facets)).toBeNull();
  });

  it("refuses an answer that isn't a job search", () => {
    expect(() => parseWorkdayList({ errorCode: "HTTP_422" })).toThrow(FeedShapeError);
  });
});

describe("workdayPostedAt", () => {
  it("turns Workday's relative days into a time before the read", () => {
    expect(workdayPostedAt("Posted Today", READ_AT)).toBe(READ_AT);
    expect(workdayPostedAt("Posted Yesterday", READ_AT)).toBe(READ_AT - DAY);
    expect(workdayPostedAt("Posted 6 Days Ago", READ_AT)).toBe(READ_AT - 6 * DAY);
    expect(workdayPostedAt("Posted 30+ Days Ago", READ_AT)).toBe(READ_AT - 31 * DAY);
    expect(workdayPostedAt("", READ_AT)).toBeNull();
  });
});

describe("parseWorkdayJob", () => {
  const [uk, us] = parseWorkdayList(WORKDAY_TARGET_PAGE).listings;
  const [israel] = parseWorkdayList(WORKDAY_TARGET_NEXT).listings;

  it("reads the post, its exact start date, place and type, linked on the career site", () => {
    const job = parseWorkdayJob(WORKDAY_JOB_UK, NVIDIA, uk!, "NVIDIA", READ_AT);
    expect(job).toMatchObject({
      externalId:
        "nvidia/NVIDIAExternalCareerSite/job/UK-Remote/AI-Natives-Sales-Account-Manager---UK_JR2024148",
      company: "NVIDIA",
      title: "AI Natives Sales Account Manager - UK",
      location: "UK, Remote",
      remote: true,
      employmentType: "full_time",
      postedAt: Date.parse("2026-11-20"),
      validThrough: null,
      url: "https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite/job/UK-Remote/AI-Natives-Sales-Account-Manager---UK_JR2024148",
    });
    expect(job!.text).toContain(
      "- Build account plans in Salesforce and forecast quarterly revenue.",
    );
    expect(job!.listingOnly).toBeUndefined();
  });

  it("names the country when the place leaves it out, and lists every location", () => {
    const job = parseWorkdayJob(WORKDAY_JOB_ISRAEL, NVIDIA, israel!, "NVIDIA", READ_AT);
    expect(job).toMatchObject({
      location: "Hof HaCarmel Campus, Israel · Israel, Raanana · Israel, Yokneam",
      remote: false,
      postedAt: Date.parse("2026-11-21"),
    });
  });

  it("hashes the same for the post and its list entry, so an unchanged job isn't read again", () => {
    const listed = workdayListingJob(NVIDIA, uk!, "NVIDIA", READ_AT)!;
    const read = parseWorkdayJob(WORKDAY_JOB_UK, NVIDIA, uk!, "NVIDIA", READ_AT)!;
    expect(listed).toMatchObject({ externalId: read.externalId, listingOnly: true, text: "" });
    expect(listed.hashKey).toBe(read.hashKey);
    expect(workdayListingJob(NVIDIA, us!, "NVIDIA", READ_AT)!.postedAt).toBe(READ_AT - 31 * DAY);
  });

  it("drops a post that no longer takes applications", () => {
    const closed = {
      ...WORKDAY_JOB_UK,
      jobPostingInfo: { ...WORKDAY_JOB_UK.jobPostingInfo, canApply: false },
    };
    expect(parseWorkdayJob(closed, NVIDIA, uk!, "NVIDIA", READ_AT)).toBeNull();
  });
});

describe("the place of a job in several places", () => {
  const listing = (locationsText: string, externalPath: string) => ({
    externalPath,
    title: "Scientist",
    locationsText,
    postedOn: "Posted Today",
  });

  it("is the main one its address names, when the list only counts them", () => {
    expect(listingPlace(listing("3 Locations", "/job/Madrid/Scientist_R1"))).toBe("Madrid");
    expect(
      listingPlace(listing("2 Locations", "/job/USA---New-Jersey---Rahway/Scientist_R1")),
    ).toBe("USA - New Jersey - Rahway");
    expect(listingPlace(listing("2 Standorte", "/job/Berlin--Germany/Scientist_R1"))).toBe(
      "Berlin, Germany",
    );
  });

  it("stays as listed when the list names it, or the address doesn't", () => {
    expect(listingPlace(listing("Oslo", "/job/Bergen/Scientist_R1"))).toBe("Oslo");
    expect(listingPlace(listing("3 Locations", "/job/Scientist_R1"))).toBe("3 Locations");
  });

  it("marks the stored job as changed, so it is read again with its place", () => {
    const at = (text: string) =>
      workdayListingJob(NVIDIA, listing(text, "/job/Madrid/Scientist_R1"), "NVIDIA", READ_AT)!;
    expect(at("3 Locations").location).toBe("Madrid");
    expect(at("3 Locations").hashKey!.split("\u0000").at(-1)).toBe("Madrid");
    expect(at("Oslo").hashKey!.split("\u0000").at(-1)).toBe("/job/Madrid/Scientist_R1");
  });
});
