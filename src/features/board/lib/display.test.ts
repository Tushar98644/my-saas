import { describe, expect, it } from "vitest";
import { displayPlace, displayTitle, plainRole, titleKey } from "./display";

describe("board titles", () => {
  it.each([
    ["Software Engineer, Berlin 80k-100k", "Software Engineer, Berlin"],
    ["Teamleiter Vertrieb (m/w/d)", "Teamleiter Vertrieb"],
    [
      "Junior Sales Representative - German Speaker (f/m/d)",
      "Junior Sales Representative - German Speaker",
    ],
    ["Product Owner (m/f/d)", "Product Owner"],
    ["Senior Engineer | UK | Remote", "Senior Engineer"],
    ["Enterprise Account Executive | New York | Remote", "Enterprise Account Executive"],
    ["Product Designer #896", "Product Designer"],
    ["Bi Analyst", "BI Analyst"],
    ["Ux Designer", "UX Designer"],
    ["It Support Specialist", "IT Support Specialist"],
    ["Make It Happen Lead", "Make It Happen Lead"],
    ["Lead Software Engineer (Remote)", "Lead Software Engineer"],
    ["Affiliate Manager (Remote - Cyprus)", "Affiliate Manager"],
    ["Software Engineer - Mobile", "Software Engineer - Mobile"],
    ["Data Engineer (Python)", "Data Engineer (Python)"],
  ])("%s reads %s", (title, shown) => {
    expect(displayTitle(title)).toBe(shown);
  });

  it("keys repeats by title without the place", () => {
    expect(titleKey("Dental Assistant - Quincy", "Quincy, MA")).toBe(titleKey("Dental Assistant"));
    expect(titleKey("Dental Assistant (m/w/d)")).toBe("dental assistant");
    expect(titleKey("Software Engineer - Backend")).not.toBe(titleKey("Software Engineer"));
  });
});

describe("board places", () => {
  it.each<[string, number | undefined, string]>([
    ["Remote · Remote (United States | Canada)", undefined, "Remote, US or Canada"],
    ["US, Minnesota, Maplewood", 5036588, "Maplewood, MN"],
    ["Cincinnati, OH;", 4508722, "Cincinnati, OH"],
    ["Cincinnati, OH; Chicago, IL", 4508722, "Cincinnati +1"],
    ["Media Markt, Lübeck-Ci…", 2875601, "Lübeck, Germany"],
    ["Remote Spain", undefined, "Remote, Spain"],
    ["Remote · Spain", undefined, "Remote, Spain"],
    ["Remote · Erfurt · Heilbronn", 2929670, "Remote, Erfurt or Heilbronn"],
    ["Lübeck · München · Berlin", 2875601, "Lübeck, München +1"],
    ["Jacksonville, Florida, United States", 4160021, "Jacksonville, FL"],
    ["London, England, United Kingdom", 2643743, "London, UK"],
    ["Sweden | Remote", undefined, "Remote, Sweden"],
    ["Remote · US Only", undefined, "Remote, US"],
    ["Remote · Austria, Croatia, Germany, Hungary", undefined, "Remote, Austria, Croatia +2"],
    ["Remote · Worldwide", undefined, "Remote, anywhere"],
    ["Remote", undefined, "Remote"],
    ["New York, NY", undefined, "New York, NY"],
    ["US, Missouri, Nevada", undefined, "Nevada, MO"],
  ])("%s reads %s", (location, city, shown) => {
    const place = displayPlace(location, { city });
    expect(place).toBe(shown);
    expect(place).not.toMatch(/·|[;,.-]$|Remote.*Remote/);
  });
});

describe("role names", () => {
  it("reads an occupation as people say it", () => {
    expect(plainRole("Sales Representative (technical products)")).toBe("Sales representative");
    expect(plainRole("Business Operations Specialist (other)")).toBe(
      "Business operations specialist",
    );
    expect(plainRole("Computer or Information Systems Manager")).toBe("IT manager");
    expect(plainRole("Software Developer")).toBe("Software developer");
    expect(plainRole("SEO Specialist")).toBe("SEO specialist");
  });
});
