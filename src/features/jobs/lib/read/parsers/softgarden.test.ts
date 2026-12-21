import { describe, expect, it } from "vitest";
import { FeedShapeError } from "./shared";
import { parseSoftgarden, softgardenCompanyName, softgardenListUrl } from "./softgarden";

// Shaped like an employer's board at {company}.softgarden.io/de/vacancies (trimmed; made-up company and jobs).
const row = (id: string, day: string, title: string, places: string[]) => `
  <div class="matchElement" id="job_id_${id}">
    <div class="matchValue date">${day}</div><div target="_blank" class="matchValue title">
      <a href="../job/${id}/Verk%C3%A4ufer-m-w-d-?jobDbPVId=294&amp;l=de" target="_blank">${title}</a>
    </div><div class="matchValue audience">Berufserfahrene</div><div class="matchValue ProjectGeoLocationCity">
      ${places.map((place) => `<div class="location-container"><span class="location-view-item">${place}</span></div>`).join("")}
    </div>
  </div>`;
const page = (
  rows: string,
) => `<html lang="de"><head><title>Karriere Board | Muster &amp; Co</title></head><body>
  <div class="matchContainer"><div class="matchElement matchHeadline"></div>${rows}</div></body></html>`;

describe("softgarden career boards", () => {
  it("reads title, day, place and the job's own page", () => {
    const jobs = parseSoftgarden(
      page(
        row("69524438", "21.12.26", "Verkäufer (m/w/d) &amp; Kasse", ["Kusel"]) +
          row("69237817", "02.11.26", "Projektleiter", ["Heimsheim,", "Deutschland"]) +
          row("69237818", "99.99.26", "Berater", ["Berlin", "Remote"]) +
          row("69237818", "01.11.26", "Berater", ["Berlin"]),
      ),
      "Muster & Co",
      "muster.softgarden.io",
    );
    expect(jobs).toHaveLength(3);
    expect(jobs[0]).toEqual({
      externalId: "69524438",
      company: "Muster & Co",
      title: "Verkäufer (m/w/d) & Kasse",
      location: "Kusel",
      remote: false,
      employmentType: null,
      postedAt: Date.UTC(2026, 11, 21),
      validThrough: null,
      url: "https://muster.softgarden.io/job/69524438/Verk%C3%A4ufer-m-w-d-",
      text: "",
    });
    expect(jobs[1]).toMatchObject({
      location: "Heimsheim, Deutschland",
      postedAt: Date.UTC(2026, 10, 2),
    });
    expect(jobs[2]).toMatchObject({ location: "Berlin · Remote", remote: true, postedAt: null });
  });

  it("names the employer, and refuses a page that is no board", () => {
    expect(softgardenListUrl("muster")).toBe("https://muster.softgarden.io/de/vacancies");
    expect(softgardenCompanyName(page(""))).toBe("Muster & Co");
    expect(parseSoftgarden(page(""), "Muster", "muster.softgarden.io")).toEqual([]);
    expect(parseSoftgarden('<div class="no-jobs"><h2>Keine</h2></div>', "Muster", "x")).toEqual([]);
    expect(() => parseSoftgarden("<html>Wartung</html>", "Muster", "x")).toThrow(FeedShapeError);
  });
});
