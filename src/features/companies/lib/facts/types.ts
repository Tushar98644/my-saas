// Company details and founders (docs/job-files.md "Company details"). Public facts go to everyone; founders are a Pro
// feature and live only in the private bucket.

export type CompanyAbout = {
  // Wikidata's own short description (CC0) or a sentence written from the facts below; never a site's own prose.
  summary?: string;
  website?: string;
  founded?: number;
  hq?: string;
  industry?: string;
  // How many people work there, as a range: "51-200", "10001+".
  size?: string;
};

export type Founder = {
  name: string;
  role: string;
  // Only when Wikidata has it or the company's own site links to it.
  profile?: string;
};

export type LockedFounders = { locked: true; count: number };
export type OpenFounders = { locked: false; people: Founder[] };

// One company as the refresh keeps it (private, never served): with where each field came from, and when.
export type FactsRecord = {
  at: number;
  domain?: string;
  // A website that may be its own (bulk.ts), until the refresh has looked.
  hint?: string;
  about: CompanyAbout;
  founders: Founder[];
  // The version of its logo in the public bucket (logo.ts), when its site gives one.
  logo?: string;
  // Field name ("founded", "founder:Ada Lovelace") -> page address, Wikidata item or open file (bulk.ts rank).
  sources: Record<string, string>;
  // Refreshes in a row that could not read the company's site; the last good record is kept meanwhile.
  misses?: number;
};

// People and companies that asked to be left out. A person with no slug is left out everywhere.
export type Removals = {
  companies: string[];
  people: { name: string; slug?: string }[];
};
