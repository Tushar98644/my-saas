import { describe, expect, it } from "vitest";
import { manatalJobUrl, manatalListUrl, parseManatal } from "./manatal";
import { FeedShapeError } from "./shared";

// Shaped like api.careers-page.com/open/v1/career-pages/{slug}/job-posts on 2026-12-21 (trimmed).
const PAGE = {
  items: [
    {
      id: "AADC39F3-2394-4c8d-b4bb-72278c568f8a",
      status: "published",
      visibility: "public",
      is_pinned: false,
      is_hide_salary: false,
      payment_frequency: "month",
      currency: "PHP",
      minimum_salary: "30000.00",
      maximum_salary: "45000.00",
      location: {
        country: "Philippines",
        city: "Makati",
        state: "Metro Manila",
        latitude: 0.0,
        longitude: 0.0,
      },
      translations: [
        { language_code: "th", name: "วิศวกรข้อมูล", description: "<p>ไทย</p>" },
        {
          language_code: "en",
          name: " Data Engineer ",
          description: "<p><strong>About us</strong></p>\n<p>We build payments.</p>",
        },
      ],
      client: null,
    },
    {
      id: "1b2c3d4e-0000-4000-8000-000000000001",
      status: "published",
      is_hide_salary: true,
      payment_frequency: "year",
      currency: "SGD",
      minimum_salary: 90000,
      maximum_salary: 120000,
      location: { country: "Singapore", city: "Singapore", state: "" },
      translations: [{ language_code: "en", name: "Remote Product Designer", description: "" }],
      client: null,
    },
    {
      id: "1b2c3d4e-0000-4000-8000-000000000002",
      status: "unpublished",
      location: null,
      translations: [{ language_code: "en", name: "Old job", description: "" }],
    },
    { id: "not-a-uuid", status: "published", translations: [{ name: "Bad id" }] },
    {
      id: "1b2c3d4e-0000-4000-8000-000000000003",
      status: "published",
      location: null,
      translations: [],
    },
  ],
  total: 5,
  page: 1,
  size: 250,
  pages: 1,
};

describe("parseManatal", () => {
  it("reads the English title, place, salary and the post's own page", () => {
    const jobs = parseManatal(PAGE, "Acme PH", "acme-ph");
    expect(jobs).toHaveLength(2);
    expect(jobs[0]).toMatchObject({
      externalId: "aadc39f3-2394-4c8d-b4bb-72278c568f8a",
      company: "Acme PH",
      title: "Data Engineer",
      location: "Makati, Metro Manila, Philippines",
      remote: false,
      employmentType: null,
      postedAt: null,
      url: "https://acme-ph.careers-page.com/jobs/aadc39f3-2394-4c8d-b4bb-72278c568f8a",
      pay: { min: 30000, max: 45000, currency: "PHP", period: "month" },
    });
    expect(jobs[0]!.text).toContain("We build payments.");
  });

  it("leaves a hidden salary unread and names one town once", () => {
    const job = parseManatal(PAGE, "Acme PH", "acme-ph")[1]!;
    expect(job.pay).toBeUndefined();
    expect(job.location).toBe("Remote · Singapore");
    expect(job.remote).toBe(true);
  });

  it("refuses a body that is no page of posts", () => {
    expect(() => parseManatal({ code: "CAREER_PAGE_NOT_FOUND" }, "X", "x")).toThrow(FeedShapeError);
  });

  it("builds the list and post addresses", () => {
    expect(manatalListUrl("avalon-sg")).toBe(
      "https://api.careers-page.com/open/v1/career-pages/avalon-sg/job-posts?size=250",
    );
    expect(manatalJobUrl("avalon-sg", "abc")).toBe("https://avalon-sg.careers-page.com/jobs/abc");
  });
});
