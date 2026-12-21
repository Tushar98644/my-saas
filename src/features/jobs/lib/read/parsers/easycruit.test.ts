import { describe, expect, it } from "vitest";
import { easycruitListUrl, parseEasycruit } from "./easycruit";
import { FeedShapeError } from "./shared";

// Shaped like a career site's export at {company}.easycruit.com/export/xml/vacancy/list.xml (trimmed; made-up jobs).
const vacancy = (id: number, title: string, town: string, countries: string[], host: string) => `
  <Vacancy id="${id}" date_start="2026-12-02" date_end="2027-01-10" reference_number="" date_modified="2026-12-01 23:30:27">
  <Versions><Version language="nb"><Title>${title}</Title><Location>${town}</Location><Region>${countries
    .map((name) => `<Country id="160" name="${name}"><County id="34">Viken</County></Country>`)
    .join("")}</Region><Categories><Item type="duration" id="permanent">Fast</Item>
  <Item type="extent" id="fulltime">Heltid</Item></Categories></Version></Versions><Departments><Department id="9">
  <Name>Drift</Name><VacancyURL>https://${host}/vacancy/${id}/9</VacancyURL></Department></Departments></Vacancy>`;
const list = (...vacancies: string[]) =>
  `<?xml version="1.0"?><VacancyList generated="2026-12-21T15:07:40" xmlns="urn:EasyCruit">${vacancies.join("")}</VacancyList>`;

describe("EasyCruit vacancy lists", () => {
  it("reads title, place, dates, type and the vacancy's page", () => {
    const host = "eksempel.easycruit.com";
    const jobs = parseEasycruit(
      list(
        vacancy(3683615, "Sykepleier &amp; leder ", "Gjøvik", ["Norge"], host),
        vacancy(3683616, "Selger", "Oslo", ["Norge", "Sverige"], host),
        vacancy(3683617, "Elsewhere", "Oslo", ["Norge"], "evil.example.com"),
      ),
      "Eksempel",
      host,
    );
    expect(jobs).toHaveLength(2);
    expect(jobs[0]).toEqual({
      externalId: "3683615",
      company: "Eksempel",
      title: "Sykepleier & leder",
      location: "Gjøvik, Norge",
      remote: false,
      employmentType: "full_time",
      postedAt: Date.UTC(2026, 11, 2),
      validThrough: Date.UTC(2027, 0, 10),
      url: "https://eksempel.easycruit.com/vacancy/3683615/9",
      text: "",
    });
    expect(jobs[1]!.location).toBe("Oslo · Norge · Sverige");
  });

  it("refuses anything but a vacancy list", () => {
    expect(easycruitListUrl("foi")).toBe("https://foi.easycruit.com/export/xml/vacancy/list.xml");
    expect(() => parseEasycruit("<html></html>", "X", "x")).toThrow(FeedShapeError);
  });
});
