import { describe, expect, it } from "vitest";
import type { MapPin } from "@/features/jobs/lib/feed/types";
import { RANKED, rankCities } from "./map-rank";

const pin = (name: string, city: string, lng: number): MapPin => ({
  name,
  lat: 0,
  lng,
  city: { name: city, country: "DE", admin: "" },
  roles: 1,
  total: 1,
  hiring: true,
});

const job = (id: string, company: string, location: string) => ({
  id,
  company,
  title: "Engineer",
  location,
});

describe("rankCities", () => {
  it("numbers each city by its best-placed job and finds each job's city", () => {
    const pins = [pin("Acme", "Berlin", 13), pin("Acme", "München", 11), pin("Bolt", "Berlin", 13)];
    const ranks = rankCities(
      pins,
      [
        job("1", "Bolt", "Berlin, Germany"),
        job("2", "Acme", "Munchen, Germany"),
        job("3", "Acme", "Berlin"),
        job("4", "Nobody", "Hamburg"),
      ],
      11,
    );
    expect(ranks.ranked.map((entry) => [entry.pin.city.name, entry.rank, entry.jobIds])).toEqual([
      ["Berlin", 11, ["1", "3"]],
      ["München", 12, ["2"]],
    ]);
    expect(ranks.cityOfJob.get("3")).toBe(ranks.ranked[0]?.key);
    expect(ranks.pinOfJob.get("2")?.name).toBe("Acme");
    expect(ranks.cityOfJob.has("4")).toBe(false);
  });

  it("numbers no more than RANKED cities, but still places every job", () => {
    const pins = Array.from({ length: RANKED + 2 }, (_, i) => pin(`Co${i}`, `City${i}`, i));
    const jobs = pins.map((item, i) => job(String(i), item.name, item.city.name));
    const ranks = rankCities(pins, jobs, 1);
    expect(ranks.ranked).toHaveLength(RANKED);
    expect(ranks.cityOfJob.size).toBe(RANKED + 2);
  });
});
