import { describe, expect, it } from "vitest";
import { nearestRussianCity, parseTrudvsemVacancy, trudvsemFile } from "./trudvsem";

// Shaped like one record of the daily file (trimmed), with made-up people, numbers and ids.
const FIELDS: Record<string, string> = {
  id: "00000000-1111-11f1-8000-000000000001",
  vacancyName: "Водитель автобуса",
  fullCompanyName: "ООО &quot;Пример&quot;",
  vacancyUrl: "https://trudvsem.ru/vacancy/card/1000000000001/00000000-1111-11f1-8000-000000000001",
  visibility: "Видно всем",
  deleted: "false",
  latitude: "55.80",
  longitude: "49.20",
  busyType: "Частичная занятость",
  scheduleType: "Сменная работа",
  salaryMin: "50000",
  salaryMax: "70000",
  datePublished: "2026-12-01T11:53:26+0300",
  creationDate: "2026-10-01T09:00:00+0300",
  codeProfessionalSphere: "Transport",
  responsibilities: "Звонить Ивану Примерову, +7 900 000-00-00, hr@example.ru",
  contactPerson: "Примеров Иван",
  contactValue: "hr@example.ru",
};
const record = (changes: Record<string, string | null> = {}) =>
  `<vacancy typeof="JobPosting">${Object.entries({ ...FIELDS, ...changes })
    .map(([name, value]) => (value === null ? "" : `<${name}>${value}</${name}>`))
    .join("\n")}</vacancy>`;

describe("parseTrudvsemVacancy", () => {
  it("reads a vacancy with its nearest city, type, monthly pay and date", () => {
    expect(parseTrudvsemVacancy(record())).toEqual({
      externalId: "1000000000001/00000000-1111-11f1-8000-000000000001",
      company: 'ООО "Пример"',
      title: "Водитель автобуса",
      location: "Kazan, Russia",
      remote: false,
      employmentType: "part_time",
      seniority: null,
      work: { kind: "driving" },
      postedAt: Date.parse("2026-12-01T08:53:26Z"),
      validThrough: null,
      url: FIELDS.vacancyUrl,
      text: "",
      pay: { min: 50_000, max: 70_000, currency: "RUB", period: "month" },
    });
  });

  it("keeps nothing of the post or its contact people", () => {
    expect(JSON.stringify(parseTrudvsemVacancy(record()))).not.toMatch(/Пример[^"\\]|900|@/);
  });

  it("leaves out hidden and removed records, and ones without a title, employer or link", () => {
    const without: Record<string, string | null>[] = [
      { visibility: "Скрыто" },
      { deleted: "true" },
      { vacancyName: null },
      { fullCompanyName: "" },
      { vacancyUrl: null },
    ];
    for (const changes of without) expect(parseTrudvsemVacancy(record(changes))).toBeNull();
  });

  it("gives no pay without both ends, the schedule's type, and no city far from one", () => {
    expect(
      parseTrudvsemVacancy(
        record({ salaryMax: null, busyType: null, scheduleType: "Полный рабочий день" }),
      ),
    ).toMatchObject({ pay: null, employmentType: "full_time" });
    expect(parseTrudvsemVacancy(record({ latitude: "70", longitude: "120" }))?.location).toBe(
      "Russia",
    );
    expect(parseTrudvsemVacancy(record({ latitude: null }))?.location).toBe("Russia");
    expect(nearestRussianCity(55.75, 37.62)?.ascii).toBe("Moscow");
  });

  it("takes no years asked as entry level only where no training is asked either", () => {
    const level = (experienceRequirements: string, educationType: string) =>
      parseTrudvsemVacancy(record({ experienceRequirements, educationType }))?.seniority;
    expect(level("0", "Общее образование")).toBe("junior");
    expect(level("0", "Высшее образование — специалитет, магистратура")).toBeNull();
    expect(level("3", "Среднее профессиональное образование")).toBe("mid");
  });

  it("reads remote work", () => {
    const busyType = "Дистанционная (удаленная) работа";
    expect(parseTrudvsemVacancy(record({ busyType }))?.remote).toBe(true);
  });
});

describe("trudvsemFile", () => {
  it("takes the newest data file, never the structure file", () => {
    const at = "https://opendata.trudvsem.ru/7710538364-vacancy/";
    const list = ["data-20261220T1", "data-20261221T1"].map(
      (n) => `<source>${at}${n}.xml</source>`,
    );
    expect(trudvsemFile(`${list.join("")}<source>${at}structure-1.xsd</source>`)?.href).toBe(
      `${at}data-20261221T1.xml`,
    );
    expect(trudvsemFile("<html></html>")).toBeNull();
  });
});
