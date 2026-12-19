import { describe, expect, it } from "vitest";
import { placeFit, postPlace, resumePlace } from "./place";

describe("postPlace", () => {
  it("reads the line under the title, keeping only its place", () => {
    expect(
      postPlace("Senior Backend Engineer\nNorthwind Payments · Remote (EU)\n\nAbout us"),
    ).toEqual({
      type: "remote",
      places: ["g:eu"],
      text: "Remote (EU)",
    });
  });

  it("reads a location line and the link's location field", () => {
    expect(postPlace("Designer\nAbout us\nLocation: Berlin, Germany (hybrid)")).toMatchObject({
      type: "hybrid",
      places: ["DE"],
    });
    expect(postPlace("Designer", "Toronto, ON")).toMatchObject({
      places: ["CA"],
      text: "Toronto, ON",
    });
  });

  it("says nothing when the post doesn't say where", () => {
    expect(postPlace("Senior Product Designer\nRequirements\n- Figma")).toEqual({
      type: null,
      places: [],
      text: null,
    });
  });
});

describe("resumePlace", () => {
  it("uses the parsed location, else a top line part that is only a place", () => {
    expect(resumePlace("Berlin, Germany")).toEqual({ places: ["DE"], text: "Berlin, Germany" });
    expect(
      resumePlace("", ["JORDAN ELLIS", "Product Designer | Toronto | jordan@example.com"]),
    ).toEqual({ places: ["CA"], text: "Toronto" });
  });

  it("never reads the name line as a place", () => {
    expect(resumePlace("", ["Jordan", "Product Designer"])).toBeNull();
  });
});

describe("placeFit", () => {
  const toronto = { places: ["CA"], text: "Toronto" };
  it("matches a country inside the post's region", () => {
    expect(
      placeFit(
        { type: "remote", places: ["g:eu"], text: "Remote (EU)" },
        { places: ["DE"], text: "Berlin" },
      ),
    ).toBe("same");
    expect(placeFit({ type: "remote", places: ["g:eu"], text: "Remote (EU)" }, toronto)).toBe(
      "different",
    );
  });

  it("counts a remote post with no place as a fit", () => {
    expect(placeFit({ type: "remote", places: [], text: "Remote" }, toronto)).toBe("remote");
  });

  it("can't judge an office job with no place, or a resume that names none", () => {
    expect(placeFit({ type: "onsite", places: [], text: "On-site" }, toronto)).toBeNull();
    expect(placeFit({ type: null, places: ["US"], text: "New York" }, null)).toBeNull();
  });
});
