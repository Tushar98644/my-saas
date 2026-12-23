import { describe, expect, it } from "vitest";
import { mpsvDetailUrl, parseMpsv } from "./mpsv";
import { FeedShapeError } from "./shared";

// Shaped like one vacancy of the register (trimmed).
const VACANCY = {
  portalId: 67272804,
  pozadovanaProfese: { cs: "Svářeč" },
  profeseCzIsco: { id: "CzIsco/72121" },
  zamestnavatel: { nazev: "Kovo s.r.o." },
  datumVlozeni: "2026-12-18T00:00:00",
  expirace: "2027-01-31T00:00:00",
  upresnujiciInformace: { cs: "Volejte pana Nováka, 735 350 555, novak@example.cz." },
  mesicniMzdaOd: 32_000,
  mesicniMzdaDo: 41_000,
  typMzdy: { id: "TypMzdy/mesic" },
  pocetHodinTydne: 40,
  pracovnePravniVztahy: [{ id: "PracovnepravniVztah/plny" }],
  mistoVykonuPrace: { pracoviste: [{ adresa: { kraj: { id: "Kraj/116" } } }] },
};
const read = (change: object) => parseMpsv({ polozky: [{ ...VACANCY, ...change }] })[0]!;

describe("parseMpsv", () => {
  it("reads a vacancy without the contact person's number and address", () => {
    const job = read({});
    expect(job).toMatchObject({
      externalId: "67272804",
      company: "Kovo s.r.o.",
      title: "Svářeč",
      location: "South Moravian Region · Czechia",
      employmentType: "full_time",
      work: { kind: "factory", coded: true },
      url: mpsvDetailUrl(67272804),
      pay: { currency: "CZK", period: "month", min: 32_000, max: 41_000 },
    });
    expect(job.text).toContain("Monthly pay: 32 000 CZK to 41 000 CZK");
    expect(job.text).not.toMatch(/735|example\.cz/);
  });

  it("goes by the kind of pay, not the field's name", () => {
    const hourly = { typMzdy: { id: "TypMzdy/hod" } };
    const job = read({ ...hourly, mesicniMzdaOd: 180, mesicniMzdaDo: 230 });
    expect(job.pay).toEqual({ currency: "CZK", period: "hour", min: 180, max: 230 });
    expect(job.text).toContain("Hourly pay: 180 CZK to 230 CZK");
    // A month's pay under the hourly kind is nobody's pay.
    expect(read(hourly).pay).toBeNull();
  });

  it("keeps the lowest pay alone as a floor", () => {
    expect(read({ mesicniMzdaDo: null }).pay).toMatchObject({ min: 32_000, from: true });
    expect(read({ mesicniMzdaOd: null, mesicniMzdaDo: null }).pay).toBeNull();
  });

  it("refuses another shape", () => {
    expect(() => parseMpsv({ jobs: [] })).toThrow(FeedShapeError);
    expect(parseMpsv({ polozky: [{ ...VACANCY, pozadovanaProfese: null }] })).toEqual([]);
  });
});
