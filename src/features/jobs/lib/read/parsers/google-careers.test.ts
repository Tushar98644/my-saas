import { describe, expect, it } from "vitest";
import { parseGoogleCareers } from "./google-careers";
import { FeedShapeError } from "./shared";

// Shaped like Google's careers feed on 2026-12-22 (trimmed).
const job = (id: number, remote: string, text: string, ...places: string[][]) =>
  `<job><published>2026-12-15T07:36:15.726Z</published><jobid>${id}</jobid><title>R&amp;D Engineer</title>` +
  `<description>&lt;p&gt;${text}&lt;/p&gt;</description>` +
  `<url>https://careers.google.com/jobs/results/${id}-engineer/</url><jobtype>FULL_TIME</jobtype>` +
  `<employer>DeepMind</employer><isRemote>${remote}</isRemote><isHybrid>Yes</isHybrid><locations>${places
    .map(
      ([city, state, country]) =>
        `<location><city>${city}</city><state>${state}</state><country>${country}</country></location>`,
    )
    .join("")}</locations></job>`;
const feed = (...jobs: string[]) =>
  parseGoogleCareers(`<?xml version="1.0"?><jobs>${jobs.join("")}</jobs>`);

describe("parseGoogleCareers", () => {
  it("reads a job with its text, date, type and places", () => {
    expect(
      feed(job(1, "No", "Builds things.", ["Mountain View", "CA", "USA"], ["Singapore", "", ""])),
    ).toEqual([
      {
        externalId: "1",
        company: "DeepMind",
        title: "R&D Engineer",
        location: "Mountain View, CA, USA · Singapore",
        remote: false,
        employmentType: "full_time",
        postedAt: Date.parse("2026-12-15T07:36:15.726Z"),
        validThrough: null,
        url: "https://careers.google.com/jobs/results/1-engineer/",
        text: "Builds things.",
      },
    ]);
  });

  it("puts the places to work from home in first, and knows Canada's CA from California's", () => {
    const choice =
      "In-office locations: New York, NY, USA.&lt;br&gt;Remote location(s): Ontario, CA.";
    const [read] = feed(job(2, "Yes", choice, ["", "New York", "NY, USA"], ["", "Ontario", "CA"]));
    expect(read).toMatchObject({
      remote: true,
      location: "Remote · Ontario, Canada · New York, NY, USA",
    });
  });

  it("doesn't call a job remote whose post says it is on site", () => {
    for (const text of [
      "Must be able to work 100% onsite.",
      "This is strictly an on-site role.",
      "Support client facing work two to four days a week in Reston, VA.",
      "Experience with 3,000 hours of flight time.",
    ])
      expect(feed(job(3, "Yes", text, ["", "Florida", "USA"]))[0]).toMatchObject({
        remote: false,
        location: "Florida, USA",
      });
  });

  it("refuses a page that isn't the feed", () => {
    expect(() => parseGoogleCareers("<html></html>")).toThrow(FeedShapeError);
  });
});
