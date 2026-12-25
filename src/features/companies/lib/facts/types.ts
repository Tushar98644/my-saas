// Public facts go to everyone; founders are Pro and live only in the private bucket.

export type CompanyAbout = {
  // Wikidata's own description (CC0) or a sentence from the facts below; never a site's own prose.
  summary?: string;
  website?: string;
  founded?: number;
  hq?: string;
  industry?: string;
  size?: string;
};

export type Founder = {
  name: string;
  role: string;
  profile?: string;
};

export type LockedFounders = { locked: true; count: number };
export type OpenFounders = { locked: false; people: Founder[] };

export type FactsRecord = {
  at: number;
  domain?: string;
  hint?: string;
  about: CompanyAbout;
  founders: Founder[];
  logo?: string;
  logoAt?: number;
  // A logo was read and a cap kept it from being written: the company is read again on the next run.
  logoLeft?: true;
  sources: Record<string, string>;
  misses?: number;
};

// A person with no slug is left out everywhere.
export type Removals = {
  companies: string[];
  people: { name: string; slug?: string }[];
};
