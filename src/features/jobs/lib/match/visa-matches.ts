import NAMES from "@/data/employers/visa-registers.json";

// Matching by name alone is unsafe ("Kraken Technologies" is Octopus Energy's).

// sites: the company's own career sites, where another employer goes by the same name.
export type RegisterNames = {
  uk?: readonly string[];
  us?: readonly string[];
  sites?: readonly string[];
};

export const VISA_REGISTER_NAMES: Readonly<Record<string, RegisterNames>> = NAMES;
