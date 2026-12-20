// The countries with job list pages, and how much a page about each is worth: where many people look for work and pay
// for help with it comes first (owner decision 2026-12-20). `said` is the name in a sentence, after "in".
export type ListCountry = {
  code: string;
  slug: string;
  said: string;
  weight: number;
  cities: boolean;
};

const country = (code: string, slug: string, said: string, weight: number, cities = false) => ({
  code,
  slug,
  said,
  weight,
  cities,
});

export const LIST_COUNTRIES: readonly ListCountry[] = [
  country("US", "united-states", "the United States", 1, true),
  country("GB", "united-kingdom", "the United Kingdom", 1, true),
  country("DE", "germany", "Germany", 1, true),
  country("CA", "canada", "Canada", 1, true),
  country("AU", "australia", "Australia", 1, true),
  country("CH", "switzerland", "Switzerland", 0.9, true),
  country("NL", "netherlands", "the Netherlands", 0.9, true),
  country("IE", "ireland", "Ireland", 0.9, true),
  country("SG", "singapore", "Singapore", 0.8),
  country("AE", "united-arab-emirates", "the United Arab Emirates", 0.8, true),
  country("NZ", "new-zealand", "New Zealand", 0.8),
  country("AT", "austria", "Austria", 0.7),
  country("SE", "sweden", "Sweden", 0.7, true),
  country("DK", "denmark", "Denmark", 0.7),
  country("NO", "norway", "Norway", 0.7),
  country("FI", "finland", "Finland", 0.6),
  country("BE", "belgium", "Belgium", 0.6),
  country("FR", "france", "France", 0.6, true),
  country("ES", "spain", "Spain", 0.5, true),
  country("IT", "italy", "Italy", 0.5),
  country("PT", "portugal", "Portugal", 0.5),
  country("PL", "poland", "Poland", 0.5),
  country("JP", "japan", "Japan", 0.5),
  country("IN", "india", "India", 0.2),
  country("BR", "brazil", "Brazil", 0.2),
  country("MX", "mexico", "Mexico", 0.2),
];

const BY_CODE = new Map(LIST_COUNTRIES.map((item) => [item.code, item]));
export const listCountry = (code: string): ListCountry | null => BY_CODE.get(code) ?? null;
