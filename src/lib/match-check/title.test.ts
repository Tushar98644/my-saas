import { describe, expect, it } from "vitest";
import { cleanTitle, postTitle, titleMatch } from "./title";

describe("postTitle", () => {
  it("reads a pasted post's first line when it names a job", () => {
    expect(postTitle("Senior Product Designer\nRequirements\n- Figma")).toBe(
      "Senior Product Designer",
    );
    expect(postTitle("## Registered Nurse - Medical/Surgical Unit\nRiverside")).toBe(
      "Registered Nurse",
    );
    expect(postTitle("Job title: Data Analyst\nSQL")).toBe("Data Analyst");
  });

  it("prefers the title read from the link", () => {
    expect(postTitle("Anything at all", "Backend Engineer (Go)")).toBe("Backend Engineer");
  });

  it("says nothing for a sentence, a heading or a line that names no job", () => {
    expect(postTitle("We're hiring a Product Designer to join us")).toBeNull();
    expect(postTitle("About the role:\nYou will design")).toBeNull();
    expect(postTitle("Acme Inc\nDesigner")).toBeNull();
    expect(postTitle("")).toBeNull();
  });

  it("cuts the place and team off the end", () => {
    expect(cleanTitle("Product Designer | Berlin")).toBe("Product Designer");
    expect(cleanTitle("Software Engineer, Payments")).toBe("Software Engineer");
    expect(cleanTitle("Manager, Product Marketing")).toBe("Manager, Product Marketing");
    expect(cleanTitle("Entwickler (m/w/d)")).toBe("Entwickler");
  });
});

describe("titleMatch", () => {
  it("sets seniority aside", () => {
    expect(titleMatch("Senior Product Designer", ["Lead Product Designer"])).toEqual({
      fit: "full",
      mine: "Lead Product Designer",
    });
    expect(titleMatch("Product Designer", ["Sr. Product Designer"]).fit).toBe("full");
  });

  it("finds the closest title, partial when only the kind of job is shared", () => {
    expect(titleMatch("Senior Backend Engineer", ["Barista", "Frontend Engineer"])).toEqual({
      fit: "partial",
      mine: "Frontend Engineer",
    });
    expect(titleMatch("Growth Marketing Manager", ["Product Designer"])).toEqual({
      fit: "none",
      mine: null,
    });
  });

  it("reads plurals and short forms the same", () => {
    expect(titleMatch("Sales Manager", ["Sales Mgr"]).fit).toBe("full");
  });

  it("reads a headline as a title", () => {
    expect(titleMatch("Data Analyst", ["Data analyst with 4 years in retail"]).fit).toBe("full");
  });
});
