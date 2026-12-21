import { cityKeyOf } from "@/components/globe/globe-config";
import { companyKey } from "@/components/ui/company-mark";
import type { MapPin } from "@/features/jobs/lib/feed/types";

// What the map needs of each job in the list beside it.
export type MapJob = {
  id: string;
  company: string;
  title: string;
  location: string;
  remote?: boolean;
};

// Numbered badges for the list's first cities; more would crowd the globe.
export const RANKED = 10;

export type RankedCity = { key: string; pin: MapPin; rank: number; jobIds: string[] };

export type CityRanks = {
  ranked: RankedCity[];
  // Each listed job's city and its company pin there; a remote job, or one in a city with no pin, has none.
  cityOfJob: Map<string, string>;
  pinOfJob: Map<string, MapPin>;
};

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

function pinOf(byCompany: ReadonlyMap<string, MapPin[]>, job: MapJob): MapPin | null {
  const options = byCompany.get(companyKey(job.company));
  if (!options) return null;
  const place = plain(job.location);
  return options.find((option) => place.includes(plain(option.city.name))) ?? null;
}

// Each listed job's city, the cities numbered by their best-placed job.
export function rankCities(
  pins: readonly MapPin[],
  jobs: readonly MapJob[],
  firstRank: number,
): CityRanks {
  const byCompany = new Map<string, MapPin[]>();
  for (const pin of pins) {
    const key = companyKey(pin.name);
    const list = byCompany.get(key);
    if (list) list.push(pin);
    else byCompany.set(key, [pin]);
  }
  const ranked: RankedCity[] = [];
  const atCity = new Map<string, RankedCity>();
  const cityOfJob = new Map<string, string>();
  const pinOfJob = new Map<string, MapPin>();
  jobs.forEach((job, index) => {
    const pin = pinOf(byCompany, job);
    if (!pin) return;
    const key = cityKeyOf(pin.city);
    cityOfJob.set(job.id, key);
    pinOfJob.set(job.id, pin);
    let entry = atCity.get(key);
    if (!entry) {
      if (ranked.length >= RANKED) return;
      entry = { key, pin, rank: firstRank + index, jobIds: [] };
      atCity.set(key, entry);
      ranked.push(entry);
    }
    entry.jobIds.push(job.id);
  });
  return { ranked, cityOfJob, pinOfJob };
}
